import { ExpressAdapter } from "@bull-board/express";
import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { jobQueue } from "../queue/queue.js";
import { deadLetterQueue } from "../queue/deadLetterQueue.js";

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath("/admin/queues");

createBullBoard({
    queues: [new BullMQAdapter(jobQueue), new BullMQAdapter(deadLetterQueue)],
    serverAdapter,
});

export { serverAdapter };
