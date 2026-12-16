// Browsers can acknowledge a request without driving a physical motor.
export type VibrationStatus = 'requested' | 'unavailable' | 'blocked' | 'hidden' | 'pulse';

export function requestWebVibration(pattern: number | number[]): VibrationStatus {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return 'unavailable';
  }
  if (typeof document !== 'undefined' && document.hidden) return 'hidden';

  const send = (value: number | number[]) => {
    try {
      return navigator.vibrate(value);
    } catch {
      return false;
    }
  };
  if (send(pattern)) return 'requested';
  // Some browser implementations accept a single duration but reject arrays.
  if (Array.isArray(pattern) && send(500)) return 'pulse';
  return 'blocked';
}

export function testWebVibration(): VibrationStatus {
  return requestWebVibration(600);
}

export function startWebVibration(
  waveform: number[],
  cycleMs: number | null,
  report: (status: VibrationStatus) => void,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    clearTimeout(timer);
    const status = requestWebVibration(waveform);
    if (cycleMs && status !== 'hidden' && status !== 'unavailable') {
      timer = setTimeout(run, cycleMs);
    }
    report(status);
  };
  // Chrome cancels vibration when a tab is hidden. Resume only live loops.
  if (cycleMs && typeof document !== 'undefined') document.addEventListener('visibilitychange', run);
  run();
  return () => {
    clearTimeout(timer);
    if (cycleMs && typeof document !== 'undefined') document.removeEventListener('visibilitychange', run);
  };
}
