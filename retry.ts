export async function processWithRetry<T>(
    message: T,
    processor: (msg: T) => Promise<void>,
    options: { maxRetries?: number; baseDelayMs?: number; maxDelayMs?: number } = {},
) {
    const { maxRetries = 5, baseDelayMs = 1000, maxDelayMs = 30000 } = options;
    let attempt = 0;

    while (attempt <= maxRetries) {
        try {
            await processor(message);
            console.log(`[Retry] Успешно за ${attempt + 1} попытку(и)`);
            return;
        } catch (err) {
            attempt++;
            if (attempt > maxRetries) {
                console.error(`[Retry] Исчерпаны все ${maxRetries} попытки -> DLQ`);
                throw err;
            }
            const delay = Math.min(baseDelayMs * 2 ** (attempt - 1), maxDelayMs) + Math.random() * 1000;
            console.warn(
                `[Retry] Попытка ${attempt}/${maxRetries}: ${(err as Error).message}. Повтор через ${Math.round(delay)}ms`,
            );
            await new Promise((res) => setTimeout(res, delay));
        }
    }
}
