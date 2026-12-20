import mongoose from "mongoose";
import { env } from "./env.js";
import { logger } from "./logger.js";

export const connectDB = async () => {
    try {
        await mongoose.connect(env.mongoUri, {
            serverSelectionTimeoutMS: 5000,
        });
        logger.info("MongoDB connected");
    } catch (err) {
        logger.error({ err: err.message }, "MongoDB connection failed");
        process.exit(1);
    }
};

export const disconnectDB = () => mongoose.disconnect();
