type FetchJsonOptions = {
  retries?: number;
  delayMs?: number;
  onRetry?: (attempt: number) => void;
};

// The free-tier Azure SQL database auto-pauses after inactivity and can take
// up to ~60s to resume, so a request against a paused DB fails immediately
// rather than waiting. Retry with a fixed delay to ride out the wake-up.
export async function fetchJson<T>(
  url: string,
  init?: RequestInit,
  { retries = 10, delayMs = 4000, onRetry }: FetchJsonOptions = {}
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, init);
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        onRetry?.(attempt + 1);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}
