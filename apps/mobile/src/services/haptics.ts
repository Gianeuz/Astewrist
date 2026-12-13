import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { HAPTIC_PATTERNS, type EscalationStage, type HapticPatternId } from '@pabantay/core';

/**
 * Triggers best-effort local phone/browser haptic feedback so presenters & users
 * can feel distinct Pabantay buzz patterns even without physical wristband hardware.
 */
export async function playLocalHapticPreview(
  patternId: HapticPatternId,
  stage: EscalationStage = 1,
): Promise<void> {
  const spec = HAPTIC_PATTERNS[patternId];
  const waveform = spec.waveformsMs[stage];

  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(waveform);
      }
    } catch {
      // Desktop browsers may silently ignore navigator.vibrate
    }
    return;
  }

  try {
    switch (patternId) {
      case 'WELLNESS_NUDGE':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setTimeout(() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }, 140);
        break;
      case 'LOW_BATTERY':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setTimeout(() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }, 180);
        break;
      case 'TIMER_JOB_WAKEUP':
        await Haptics.impactAsync(
          stage === 1
            ? Haptics.ImpactFeedbackStyle.Light
            : stage === 2
              ? Haptics.ImpactFeedbackStyle.Medium
              : Haptics.ImpactFeedbackStyle.Heavy,
        );
        break;
      case 'JOB_CRASH_ERROR':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        break;
      case 'GEAR_GUARD_ALARM':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        setTimeout(() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        }, 180);
        break;
      case 'CONNECTION_LOST':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
    }
  } catch {
    // Ignore unsupported simulators
  }
}
