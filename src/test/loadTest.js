import "dotenv/config";
import axios from "axios";

const base = process.env.BASE_URL || "http://localhost:3000";
const headers = { "x-api-key": process.env.API_KEY };

const sendJobs = async () => {
    const results = await Promise.allSettled(
        Array.from({ length: 50 }, (_, i) =>
            axios.post(
                `${base}/job`,
                {
                    type: "email",
                    payload: { to: `user${i}@test.com`, message: `Hello ${i}` },
                },
                { headers },
            ),
        ),
    );

    const ok = results.filter((r) => r.status === "fulfilled").length;
    console.log(`${ok}/50 jobs accepted`);
    if (ok < 50) process.exitCode = 1;
};

sendJobs();
