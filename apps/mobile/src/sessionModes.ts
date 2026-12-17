import type { SessionMode } from '@astewrist/core';

// Keep stored mode IDs compatible with existing sessions.
export const SESSION_MODES = [
  'deep_work',
  'lab_exam',
  'hackathon_overnight',
  'build_ml_watch',
] as const satisfies readonly SessionMode[];

export type SelectableMode = (typeof SESSION_MODES)[number];
