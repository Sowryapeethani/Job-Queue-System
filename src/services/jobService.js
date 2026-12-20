import { randomUUID } from "node:crypto";
import { Job } from "../models/job.js";
import { jobQueue } from "../queue/queue.js";

// DB operations
export const createJobRecord = (data) => Job.create(data);

export const updateJobStatus = (jobId, update) =>
    Job.findOneAndUpdate({ jobId }, update, {
        returnDocument: "after",
        runValidators: true,
    });

export const getJobById = (jobId) =>
    Job.findOne({ jobId }).select("-_id -__v -payload").lean();

// Queue logic. jobId is generated up front so the DB record can exist before the worker sees the job.
export const addJob = (type, payload, priority = 5, jobId = randomUUID()) =>
    jobQueue.add(type, payload, {
        jobId,
        priority,
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: false,
        removeOnFail: false,
    });
