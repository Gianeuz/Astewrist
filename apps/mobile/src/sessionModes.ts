import type { SessionMode } from '@astewrist/core';

// Keep stored mode IDs compatible with existing sessions.
export const SESSION_MODES = [
  'deep_work',
  'lab_exam',
  'hackathon_overnight',
  'build_ml_watch',
] as const satisfies readonly SessionMode[];

export type SelectableMode = (typeof SESSION_MODES)[number];

export const DURATION_OPTIONS = ['25', '50', '90', '120'].map((value) => ({
  value,
  label: value + 'm',
}));
