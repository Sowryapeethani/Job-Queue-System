// Needs the full stack running: `docker compose up -d --build`, API_KEY set in .env.
import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://localhost:3000";
const headers = { "content-type": "application/json", "x-api-key": process.env.API_KEY };

const post = (body, h = headers) =>
    fetch(`${base}/job`, { method: "POST", headers: h, body: JSON.stringify(body) });

const waitFor = async (id, status, timeoutMs = 60000) => {
    const end = Date.now() + timeoutMs;
    let job;
    while (Date.now() < end) {
        job = await (await fetch(`${base}/job/${id}`, { headers })).json();
        if (job.status === status) return job;
        await new Promise((r) => setTimeout(r, 500));
    }
    assert.fail(`job ${id} never reached ${status}, last: ${JSON.stringify(job)}`);
};

test("rejects request without API key", async () => {
    assert.equal((await post({ type: "email" }, { "content-type": "application/json" })).status, 401);
});

test("rejects invalid body", async () => {
    assert.equal((await post({ payload: {} })).status, 400);
});

test("job completes", async () => {
    const res = await post({ type: "email", payload: { to: "a@b.co", message: "hi" } });
    assert.equal(res.status, 201);
    const { jobId } = await res.json();
    const job = await waitFor(jobId, "completed");
    assert.equal(job.attempts, 1);
});

test("failing job retries with backoff then completes", async () => {
    const { jobId } = await (await post({ type: "email", payload: { shouldFail: true } })).json();
    const job = await waitFor(jobId, "completed");
    assert.equal(job.attempts, 3); // fails twice (shouldFail), succeeds on attempt 3
});
