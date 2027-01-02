import type { AppIconName } from './icons';
import type { SessionMode } from '@astewrist/core';

export function getModeIconName(mode: SessionMode): AppIconName {
  switch (mode) {
    case 'deep_work':
      return 'code-slash-outline';
    case 'lab_exam':
      return 'school-outline';
    case 'hackathon_overnight':
      return 'moon-outline';
    case 'build_ml_watch':
      return 'terminal-outline';
  }
}
