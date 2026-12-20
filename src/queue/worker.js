import { Worker } from "bullmq";
import { env } from "../config/env.js";
import { redisConnection } from "../config/redis.js";
import { updateJobStatus } from "../services/jobService.js";
import { connectDB, disconnectDB } from "../config/db.js";
import { logger } from "../config/logger.js";
import { deadLetterQueue } from "./deadLetterQueue.js";

await connectDB();

const worker = new Worker(
    "jobQueue",
    async (job) => {
        const currentAttempt = job.attemptsMade + 1;

        if (currentAttempt > 1) {
            logger.warn({ jobId: job.id, attempt: currentAttempt }, "Retrying job");
        }

        await updateJobStatus(job.id, {
            status: currentAttempt > 1 ? "retrying" : "processing",
            attempts: currentAttempt,
        });

        logger.info(
            { jobId: job.id, attempt: currentAttempt, type: job.name },
            "Job started",
        );

        // Intentional failure for retry testing
        if (job.data.shouldFail && currentAttempt <= 2) {
            throw new Error("Intentional failure for retry testing");
        }

        await new Promise((r) => setTimeout(r, 2000));

        return { success: true };
    },
    {
        connection: redisConnection,
        concurrency: env.workerConcurrency,
        limiter: { max: env.rateLimitMax, duration: env.rateLimitDurationMs },
        lockDuration: 30000,
        stalledInterval: 15000,
        maxStalledCount: 2,
    },
);

// Terminal-state bookkeeping lives in events, not the processor, so a DB hiccup
// cannot turn a successful job into a retry or a DLQ entry.
worker.on("completed", async (job, result) => {
    try {
        await updateJobStatus(job.id, {
            status: "completed",
            result,
            attempts: job.attemptsMade,
        });
        logger.info({ jobId: job.id, attempt: job.attemptsMade }, "Job completed");
    } catch (err) {
        logger.error({ jobId: job.id, err: err.message }, "Failed to persist completion");
    }
});

worker.on("failed", async (job, err) => {
    if (!job) return;

    const maxAttempts = job.opts.attempts ?? 1;
    // Stalled-too-often jobs fail without consuming attempts, so treat them as final.
    const isFinal =
        job.attemptsMade >= maxAttempts || /stalled/i.test(err.message);

    logger.error(
        { jobId: job.id, attempt: job.attemptsMade, error: err.message },
        "Job failed",
    );

    if (!isFinal) {
        logger.warn(
            { jobId: job.id, nextAttempt: job.attemptsMade + 1 },
            "Job scheduled for retry",
        );
        return;
    }

    try {
        await updateJobStatus(job.id, {
            status: "failed",
            attempts: job.attemptsMade,
            result: { error: err.message },
        });

        await deadLetterQueue.add(
            "failedJob",
            { originalJobId: job.id, data: job.data, error: err.message },
            { jobId: `dlq-${job.id}` },
        );

        logger.error(
            { jobId: job.id, attempts: job.attemptsMade },
            "ALERT: Job permanently failed",
        );
    } catch (e) {
        logger.error({ jobId: job.id, err: e.message }, "Failed to record permanent failure");
    }
});

worker.on("stalled", (jobId) => {
    logger.warn({ jobId }, "Job stalled and reprocessed");
});

worker.on("error", (err) => {
    logger.error({ err: err.message }, "Worker error");
});

const shutdown = async (signal) => {
    logger.info({ signal }, "Worker shutting down");
    await worker.close();
    await deadLetterQueue.close();
    await disconnectDB();
    await redisConnection.quit();
    process.exit(0);
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
