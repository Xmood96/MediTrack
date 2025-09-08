export async function withRetry<T>(fn: () => Promise<T>, retries = 3, delayMs = 500): Promise<T> {
  let attempt = 0
  while (true) {
    try {
      return await fn()
    } catch (err: any) {
      attempt++
      const msg = String(err?.message || err)
      const isNetwork = msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')
      if (!isNetwork || attempt > retries) throw err
      // exponential backoff
      const wait = delayMs * Math.pow(2, attempt - 1)
      await new Promise((res) => setTimeout(res, wait))
    }
  }
}
