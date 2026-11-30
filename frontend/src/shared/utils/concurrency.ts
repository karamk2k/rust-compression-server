/** Runs `worker` over `items` with at most `limit` calls in flight. */
export async function runWithConcurrency<T>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  const queue = [...items]
  const runnerCount = Math.max(1, Math.min(limit, queue.length))
  const runners = Array.from({ length: runnerCount }, async () => {
    while (queue.length > 0) {
      const item = queue.shift() as T
      await worker(item)
    }
  })
  await Promise.all(runners)
}
