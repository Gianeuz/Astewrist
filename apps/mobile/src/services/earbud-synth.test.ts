import { expect, it } from 'vitest';
import { buildToneSchedule, t } from '@astewrist/core';
import { renderEarbudPulse } from './earbud-synth.mjs';

it('defaults to Soft Chime and retains the saved alert style IDs', () => {
  const preview = buildToneSchedule('WELLNESS_NUDGE');
  expect(t('en', 'output.tone.' + preview.toneStyle)).toBe('Soft Chime');
  expect(preview.pulses.map((p) => p.frequencyHz)).toEqual([523, 659]);
  expect(t('en', 'output.tone.crisp_beep')).toBe('Clear Ping');
  expect(t('en', 'output.tone.low_hum')).toBe('Deep Pulse');
});

it.each(['soft_toot', 'crisp_beep', 'low_hum'] as const)(
  'renders two notes with silent edges and a gap for %s',
  (style) => {
    const schedule = buildToneSchedule('WELLNESS_NUDGE', 2, 100, style);
    const samples = new Float32Array(schedule.cycleDurationMs * 16);
    for (const pulse of schedule.pulses) renderEarbudPulse(samples, 16000, style, pulse);
    expect(samples.every((v) => Math.abs(v) < 1)).toBe(true);
    expect(samples.slice(1599, 3201).every((v) => v === 0)).toBe(true);
    for (const note of [samples.slice(0, 1600), samples.slice(3200)]) {
      expect(Math.max(...note)).toBeGreaterThan(0.3);
      expect(Math.abs(note[0]) + Math.abs(note[note.length - 1])).toBe(0);
    }
  },
);
