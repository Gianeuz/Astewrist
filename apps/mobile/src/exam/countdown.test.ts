import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startCountdown } from './countdown';

describe('custom exam countdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('updates on visible second boundaries and expires once at the exact deadline', () => {
    const show = vi.fn();
    const expire = vi.fn();
    const clock = startCountdown(3250, show, expire);
    expect(show).toHaveBeenLastCalledWith(3);
    vi.advanceTimersByTime(2249);
    expect(show.mock.calls).toEqual([[3], [2], [1]]);
    expect(expire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    clock.refresh();
    expect(expire).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('catches up after suspension without accumulating timers', () => {
    const show = vi.fn();
    const expire = vi.fn();
    const clock = startCountdown(9000, show, expire);
    vi.setSystemTime(7400);
    clock.refresh();
    expect(show).toHaveBeenLastCalledWith(2);
    expect(vi.getTimerCount()).toBe(1);
    vi.setSystemTime(11000);
    clock.refresh();
    vi.runAllTimers();
    expect(expire).toHaveBeenCalledOnce();
  });

  it('handles already expired attempts and cancels on navigation or manual submission', () => {
    const expire = vi.fn();
    startCountdown(999, vi.fn(), expire);
    expect(expire).toHaveBeenCalledOnce();
    const clock = startCountdown(2100, vi.fn(), expire);
    clock.stop();
    clock.refresh();
    vi.runAllTimers();
    expect(expire).toHaveBeenCalledOnce();
  });
});
