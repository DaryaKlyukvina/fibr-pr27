import amqp from "amqplib";
import { processWithRetry } from "./retry";
import { setupQueues } from "./setup-queues";

async function startConsumer() {
    await setupQueues();

    const connection = await amqp.connect("amqp://admin:admin@localhost:5672");
    const channel = await connection.createChannel();
    channel.prefetch(1);

    console.log('[Consumer] Waiting for messages in the "tasks" queue...');

    channel.consume("tasks", async (msg) => {
        if (msg) {
            const task = JSON.parse(msg.content.toString());
            console.log(`[Consumer] Received task: ${JSON.stringify(task)}`);

            try {
                await processWithRetry(task, processTask, { maxRetries: 3, baseDelayMs: 500 });
                channel.ack(msg);
            } catch (error) {
                console.error(`[Consumer] Error processing task: ${error}`);
                channel.nack(msg, false, false);
            }
        }
    });
}

async function processTask(task: { type: string; payload: any }) {
    switch (task.type) {
        case "email":
            await processEmail(task.payload);
            break;
        default:
            throw new Error(`Unknown task type: ${task.type}`);
    }
}

async function processEmail(payload: { to: string; subject: string; body: string }) {
    return new Promise((resolve, reject) => {
        if (Math.random() < 0.7) {
            return reject(new Error("Email service unavailable"));
        }
        setTimeout(() => {
            console.log(`[Consumer] Email sent to ${payload.to} with subject "${payload.subject}"`);
            return resolve(true);
        }, 2000);
    });
}

startConsumer();
