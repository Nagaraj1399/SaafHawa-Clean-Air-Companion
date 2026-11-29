import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDebounce, SlidingWindowRateLimiter, TtlCache } from '../../src/lib/cache.ts';

describe('cache, rate limiter, and debounce', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('handles TTL cache hit, miss, expiry, size, and clear', () => {
    let now = 1000;
    const cache = new TtlCache<string>(500, () => now);

    expect(cache.get('missing')).toBeUndefined();
    cache.set('delhi', 'aqi-300');
    expect(cache.size()).toBe(1);
    expect(cache.get('delhi')).toBe('aqi-300');

    now = 1499;
    expect(cache.get('delhi')).toBe('aqi-300');

    now = 1500;
    expect(cache.get('delhi')).toBeUndefined();
    expect(cache.size()).toBe(0);

    cache.set('chennai', 'aqi-80');
    cache.clear();
    expect(cache.size()).toBe(0);
  });

  it('uses default clock when omitted in TtlCache and SlidingWindowRateLimiter', () => {
    const cache = new TtlCache<number>(60000);
    cache.set('k', 1);
    expect(cache.get('k')).toBe(1);

    const limiter = new SlidingWindowRateLimiter(1, 60000);
    expect(limiter.allow('user')).toBe(true);
    expect(limiter.allow('user')).toBe(false);
  });

  it('enforces sliding-window rate limits and resets after window passes', () => {
    let now = 0;
    const limiter = new SlidingWindowRateLimiter(2, 1000, () => now);

    expect(limiter.allow('ip1')).toBe(true);
    now = 200;
    expect(limiter.allow('ip1')).toBe(true);
    now = 300;
    expect(limiter.allow('ip1')).toBe(false);

    now = 1001;
    expect(limiter.allow('ip1')).toBe(true);

    limiter.reset();
    expect(limiter.allow('ip1')).toBe(true);
  });

  it('debounces rapid calls and supports cancellation', () => {
    vi.useFakeTimers();
    const spy = vi.fn();
    const debounced = createDebounce(spy, 300);

    debounced.call('a');
    debounced.call('ab');
    debounced.call('abc');
    expect(spy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(299);
    expect(spy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('abc');

    debounced.call('cancelled');
    debounced.cancel();
    debounced.cancel();
    vi.advanceTimersByTime(500);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
