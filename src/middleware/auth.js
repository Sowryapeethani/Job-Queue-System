import { timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

const safeEqual = (a, b) => {
    const ba = Buffer.from(String(a));
    const bb = Buffer.from(String(b));
    return ba.length === bb.length && timingSafeEqual(ba, bb);
};

// Accepts `x-api-key` header, or HTTP Basic auth (password = API key) so a browser can open the dashboard.
export const apiKeyAuth = (req, res, next) => {
    if (!env.apiKey) {
        return res.status(500).json({ error: "Server misconfigured: API_KEY not set" });
    }

    let key = req.headers["x-api-key"];

    if (!key && req.headers.authorization?.startsWith("Basic ")) {
        const decoded = Buffer.from(req.headers.authorization.slice(6), "base64").toString();
        key = decoded.slice(decoded.indexOf(":") + 1);
    }

    if (!key || !safeEqual(key, env.apiKey)) {
        res.set("WWW-Authenticate", 'Basic realm="job-queue"');
        return res.status(401).json({ error: "Unauthorized" });
    }

    next();
};
