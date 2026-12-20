import "dotenv/config";

export const env = {
    nodeEnv: process.env.NODE_ENV || "development",
    port: Number(process.env.PORT) || 3000,
    mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/taskQueue",
    redisHost: process.env.REDIS_HOST || "127.0.0.1",
    redisPort: Number(process.env.REDIS_PORT) || 6379,
    apiKey: process.env.API_KEY,
    workerConcurrency: Number(process.env.WORKER_CONCURRENCY) || 5,
    rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 10,
    rateLimitDurationMs: Number(process.env.RATE_LIMIT_DURATION_MS) || 1000,
};
