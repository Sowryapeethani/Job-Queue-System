import pino from "pino";
import { env } from "./env.js";

export const logger = pino({
    level: "info",
    ...(env.nodeEnv !== "production" && {
        transport: { target: "pino-pretty" },
    }),
});
