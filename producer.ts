import express from "express";
import amqp from "amqplib";

const app = express();
app.use(express.json());
const PORT = 3000;

async function sendMessage(queue: string, task: { type: string; payload: any }) {
    const connection = await amqp.connect("amqp://admin:admin@localhost:5672");
    const channel = await connection.createChannel();

    const message = JSON.stringify(task);
    channel.sendToQueue(queue, Buffer.from(message), { persistent: true });

    console.log(`[Producer] Sent task: ${message}`);
}

app.post("/tasks", (req, res) => {
    const { type, payload } = req.body;
    const task = {
        type,
        payload,
    };

    sendMessage("tasks", task);

    res.status(200).json({ message: "Task sent to the queue", task });
});

app.listen(PORT, () => {
    console.log(`Producer is running on http://localhost:${PORT}`);
});
