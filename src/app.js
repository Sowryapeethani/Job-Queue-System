import { env } from "./config/env.js";
import express from "express";
import { connectDB, disconnectDB } from "./config/db.js";
import { logger } from "./config/logger.js";
import { redisConnection } from "./config/redis.js";
import { createJob, getJob } from "./controllers/jobController.js";
import { serverAdapter } from "./config/bullBoard.js";
import { apiKeyAuth } from "./middleware/auth.js";

await connectDB();

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.post("/job", apiKeyAuth, createJob);
app.get("/job/:id", apiKeyAuth, getJob);
app.use("/admin/queues", apiKeyAuth, serverAdapter.getRouter());

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Invalid JSON" });
    }
    logger.error({ err: err.message }, "Request failed");
    res.status(500).json({ error: "Internal server error" });
});

const server = app.listen(env.port, () => {
    logger.info(`Server running on port ${env.port}`);
});

const shutdown = async (signal) => {
    logger.info({ signal }, "Shutting down");
    server.close();
    await disconnectDB();
    await redisConnection.quit();
    process.exit(0);
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
