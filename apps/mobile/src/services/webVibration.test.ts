import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { requestWebVibration, startWebVibration, testWebVibration } from './webVibration';

describe('browser vibration', () => {
  const waveform = [120, 600, 120];
  const tab = Object.assign(new EventTarget(), { hidden: false });
  const vibrate = vi.fn<(pattern: number | number[]) => boolean>();

  beforeEach(() => {
    vi.useFakeTimers();
    tab.hidden = false;
    vibrate.mockReset().mockReturnValue(true);
    vi.stubGlobal('navigator', { vibrate });
    vi.stubGlobal('document', tab);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('requests a single test pulse synchronously without cancelling first', () => {
    expect(testWebVibration()).toBe('requested');
    expect(vibrate.mock.calls).toEqual([[600]]);
  });

  it('distinguishes a rejected request from an unsupported browser', () => {
    vibrate.mockReturnValueOnce(false).mockImplementationOnce(() => { throw new Error(); });
    expect(testWebVibration()).toBe('blocked');
    expect(testWebVibration()).toBe('blocked');
    vi.stubGlobal('navigator', {});
    expect(testWebVibration()).toBe('unavailable');
  });

  it('uses a single buzz when a waveform is rejected', () => {
    vibrate.mockReturnValueOnce(false);
    expect(requestWebVibration(waveform)).toBe('pulse');
    expect(vibrate.mock.calls).toEqual([[waveform], [500]]);
  });

  it('resumes an active alert on return and removes all retries on stop', () => {
    const report = vi.fn();
    const stop = startWebVibration(waveform, 1800, report);
    vi.advanceTimersByTime(1800);
    expect(vibrate).toHaveBeenCalledTimes(2);
    tab.hidden = true;
    tab.dispatchEvent(new Event('visibilitychange'));
    expect(report).toHaveBeenLastCalledWith('hidden');
    vi.advanceTimersByTime(5400);
    expect(vibrate).toHaveBeenCalledTimes(2);
    tab.hidden = false;
    tab.dispatchEvent(new Event('visibilitychange'));
    expect(vibrate).toHaveBeenCalledTimes(3);
    stop();
    tab.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(5400);
    expect(vibrate).toHaveBeenCalledTimes(3);
  });

  it('does not replay an expired preview when the tab becomes visible', () => {
    tab.hidden = true;
    const stop = startWebVibration(waveform, null, vi.fn());
    tab.hidden = false;
    tab.dispatchEvent(new Event('visibilitychange'));
    expect(vibrate).not.toHaveBeenCalled();
    stop();
  });
});
