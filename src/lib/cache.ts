/** Entry stored inside a `TtlCache` instance. */
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Map-backed in-memory TTL cache with injectable clock for deterministic expiry testing.
 */
export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly ttlMs: number;
  private readonly now: () => number;

  /**
   * Creates a new TTL cache instance.
   *
   * @param ttlMs - Time-to-live duration in milliseconds.
   * @param now - Optional clock function defaulting to `Date.now`.
   */
  public constructor(ttlMs: number, now: () => number = () => Date.now()) {
    this.ttlMs = ttlMs;
    this.now = now;
  }

  /**
   * Retrieves a non-expired cached entry or `undefined` if missing or expired.
   *
   * @param key - Cache lookup key.
   * @returns Cached value or `undefined`.
   */
  public get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }
    if (this.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  /**
   * Stores a value under the given key for the configured TTL duration.
   *
   * @param key - Cache lookup key.
   * @param value - Value to store.
   */
  public set(key: string, value: T): void {
    this.store.set(key, {
      value,
      expiresAt: this.now() + this.ttlMs,
    });
  }

  /**
   * Removes all cached entries.
   */
  public clear(): void {
    this.store.clear();
  }

  /**
   * Returns the current number of stored keys (including unpruned entries).
   */
  public size(): number {
    return this.store.size;
  }
}

/**
 * Sliding-window rate limiter protecting API routes and client actions from rapid bursts.
 */
export class SlidingWindowRateLimiter {
  private readonly timestamps = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly now: () => number;

  /**
   * Creates a rate limiter for the given request cap and window duration.
   *
   * @param maxRequests - Maximum allowed requests within the window.
   * @param windowMs - Sliding window length in milliseconds.
   * @param now - Optional clock function defaulting to `Date.now`.
   */
  public constructor(maxRequests: number, windowMs: number, now: () => number = () => Date.now()) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.now = now;
  }

  /**
   * Checks whether a request for `bucketKey` is allowed and records it when permitted.
   *
   * @param bucketKey - Client or action identifier.
   * @returns `true` if allowed, `false` if rate limit is exceeded.
   */
  public allow(bucketKey: string): boolean {
    const current = this.now();
    const cutoff = current - this.windowMs;
    const recent = (this.timestamps.get(bucketKey) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= this.maxRequests) {
      this.timestamps.set(bucketKey, recent);
      return false;
    }
    recent.push(current);
    this.timestamps.set(bucketKey, recent);
    return true;
  }

  /**
   * Clears recorded request timestamps for all keys.
   */
  public reset(): void {
    this.timestamps.clear();
  }
}

/** Debounced function handle supporting clean cancellation on unmount. */
export interface DebouncedFn<Args extends unknown[]> {
  call: (...args: Args) => void;
  cancel: () => void;
}

/**
 * Wraps a callback so repeated invocations within `delayMs` collapse into the final call.
 *
 * @param fn - Target function to debounce.
 * @param delayMs - Delay duration in milliseconds.
 * @returns Debounced caller with `.call(...)` and `.cancel()`.
 */
export function createDebounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  delayMs: number,
): DebouncedFn<Args> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return {
    call: (...args: Args): void => {
      if (timer !== null) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        timer = null;
        fn(...args);
      }, delayMs);
    },
    cancel: (): void => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    },
  };
}
