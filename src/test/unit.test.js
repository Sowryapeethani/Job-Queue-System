import { test } from "node:test";
import assert from "node:assert/strict";

process.env.API_KEY = "test-key";
const { jobSchema } = await import("../validators/jobValidator.js");
const { apiKeyAuth } = await import("../middleware/auth.js");

const run = (headers) => {
    const out = {};
    const res = {
        set() {},
        status(c) {
            out.status = c;
            return { json() {} };
        },
    };
    apiKeyAuth({ headers }, res, () => (out.next = true));
    return out;
};

test("validator accepts arbitrary payload and priority", () => {
    const r = jobSchema.safeParse({ type: "email", payload: { shouldFail: true }, priority: 2 });
    assert.equal(r.success, true);
});

test("validator rejects missing type and bad priority", () => {
    assert.equal(jobSchema.safeParse({ payload: {} }).success, false);
    assert.equal(jobSchema.safeParse({ type: "x", priority: 11 }).success, false);
});

test("auth rejects missing and wrong key", () => {
    assert.equal(run({}).status, 401);
    assert.equal(run({ "x-api-key": "nope" }).status, 401);
});

test("auth accepts header key and Basic password", () => {
    assert.equal(run({ "x-api-key": "test-key" }).next, true);
    const basic = "Basic " + Buffer.from("u:test-key").toString("base64");
    assert.equal(run({ authorization: basic }).next, true);
});
