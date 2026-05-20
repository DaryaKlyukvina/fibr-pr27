import amqp from "amqplib";

export async function setupQueues() {
    const connection = await amqp.connect("amqp://admin:admin@localhost:5672");
    const channel = await connection.createChannel();

    await channel.assertExchange("dlx_exchange", "direct", { durable: true });
    await channel.assertQueue("tasks.dead", { durable: true });
    await channel.bindQueue("tasks.dead", "dlx_exchange", "dead");

    await channel.assertQueue("tasks", {
        durable: true,
        arguments: {
            "x-dead-letter-exchange": "dlx_exchange",
            "x-dead-letter-routing-key": "dead",
        },
    });

    console.log("[Setup] tasks → [dlx_exchange] → tasks.dead");
    await connection.close();
}
