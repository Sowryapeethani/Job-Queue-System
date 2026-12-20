import { z } from "zod";

export const jobSchema = z.object({
    type: z.string().min(1, "Job type is required"),
    payload: z.record(z.string(), z.unknown()).default({}),
    priority: z.number().int().min(1).max(10).optional(),
});
