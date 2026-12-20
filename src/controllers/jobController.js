import { randomUUID } from "node:crypto";
import { createJobRecord, getJobById, addJob, updateJobStatus } from "../services/jobService.js";
import { jobSchema } from "../validators/jobValidator.js";

export const createJob = async (req, res, next) => {
    try {
        const parsed = jobSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                error: "Invalid input",
                details: parsed.error.issues,
            });
        }

        const { type, payload, priority } = parsed.data;
        const jobId = randomUUID();

        // Record first, so the worker can never update a missing document.
        await createJobRecord({ jobId, type, payload, status: "pending", attempts: 0 });

        try {
            await addJob(type, payload, priority, jobId);
        } catch (err) {
            await updateJobStatus(jobId, {
                status: "failed",
                result: { error: `enqueue failed: ${err.message}` },
            });
            throw err;
        }

        return res.status(201).json({ message: "Job added to queue", jobId });
    } catch (err) {
        next(err);
    }
};

export const getJob = async (req, res, next) => {
    try {
        const job = await getJobById(req.params.id);

        if (!job) {
            return res.status(404).json({ error: "Job not found" });
        }

        return res.json(job);
    } catch (err) {
        next(err);
    }
};
