import { getNextScheduledAlert, type ActiveSessionState } from '@astewrist/core';
export function notificationPlan(state: ActiveSessionState, now: number, audio = false) {
  const { config, targetEndAtMs: end } = state;
  if (!config || !end || end <= now || !['active', 'alerting'].includes(state.status)) return [];
  const times = new Map<number, string>();
  let cursor = now;
  for (let i = 0; i < 60 && cursor < end; i++) {
    const { atMs, kind } = getNextScheduledAlert(state, cursor);
    if (!atMs || atMs <= cursor) break;
    times.set(atMs, kind);
    cursor = atMs;
  }
  if (config.mode === 'deep_work' && !config.focusBlockMin) {
    for (const [minutes, label] of [
      [config.eyeBreakIntervalMin, 'eye break'],
      [config.hydrationIntervalMin, 'hydration'],
    ] as const) {
      const step = minutes * 60000;
      if (step <= 0) continue;
      const start = state.startedAtMs! + state.totalPausedMs;
      for (
        let at = start + step * (1 + Math.floor((now - start) / step)), i = 0;
        at < end - 60000 && i < 60;
        at += step, i++
      )
        if (!times.has(at)) times.set(at, label);
    }
  }
  // Reserve the final slot even with very frequent check-ins.
  const plan = [...times]
    .filter(([at]) => at < end)
    .sort(([a], [b]) => a - b)
    .slice(0, 59);
  plan.push([end, times.get(end) ?? 'complete']);
  return plan.map(([at, kind]) => ({
    at,
    kind,
    willPlayAudio: audio && config.mode !== 'lab_exam' && !config.silentOnly,
  }));
}
