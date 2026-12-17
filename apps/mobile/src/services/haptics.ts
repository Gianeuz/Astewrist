import { Platform, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  HAPTIC_PATTERNS,
  getWaveformDurationMs,
  type AlertOutputMode,
  type AlertToneStyle,
  type EscalationStage,
  type HapticPatternId,
} from '@astewrist/core';
import {
  playEarbudTonePattern,
  stopEarbudTone,
  unlockEarbudAudio,
} from './audio-tones';

import { startWebVibration, type VibrationStatus } from './webVibration';

export interface PlayPhoneVibrationOptions {
  onStatus?: (status: VibrationStatus) => void;
  intensityPct?: number;
  repeat?: boolean;
}

export interface PlayAlertOutputOptions {
  onVibrationStatus?: (status: VibrationStatus) => void;
  outputMode: AlertOutputMode;
  patternId: HapticPatternId;
  stage?: EscalationStage;
  intensityPct?: number;
  repeat?: boolean;
  toneStyle?: AlertToneStyle;
  earbudsVolumePct?: number;
  /** When true, stops after one cycle even for repeatUntilAck patterns */
  previewOnly?: boolean;
}

let vibrationTimers: Array<ReturnType<typeof setTimeout>> = [];
let vibrationLoopInterval: ReturnType<typeof setInterval> | null = null;
let vibrationGeneration = 0;
let stopWebLoop: (() => void) | undefined;

function clearVibrationTimers(): void {
  stopWebLoop?.();
  stopWebLoop = undefined;
  for (const timer of vibrationTimers) {
    clearTimeout(timer);
  }
  vibrationTimers = [];
  if (vibrationLoopInterval) {
    clearInterval(vibrationLoopInterval);
    vibrationLoopInterval = null;
  }
}

/**
 * Immediately stops any active phone vibration pattern or repeating loop.
 */
export function stopPhoneVibration(): void {
  vibrationGeneration += 1;
  clearVibrationTimers();

  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(0);
      }
    } catch {
      // Ignore desktop browsers without Vibration API
    }
    return;
  }

  try {
    Vibration.cancel();
  } catch {
    // Ignore simulator without vibration motor
  }
}

function triggerIosPulseBurst(
  patternId: HapticPatternId,
  stage: EscalationStage,
  intensityPct: number,
  durationMs: number,
  gen: number,
): void {
  const impactStyle =
    intensityPct >= 82 || stage === 3
      ? Haptics.ImpactFeedbackStyle.Heavy
      : intensityPct >= 56 || stage === 2
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light;

  const fireOne = () => {
    if (gen !== vibrationGeneration) return;
    if (patternId === 'JOB_CRASH_ERROR') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } else if (patternId === 'GEAR_GUARD_ALARM') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else {
      void Haptics.impactAsync(impactStyle);
    }
  };

  fireOne();

  // For long sustained segments (e.g. 250ms–850ms), pulse Taptic Engine rapidly so it feels sustained
  if (durationMs >= 220) {
    const stepMs = 110;
    for (let offset = stepMs; offset < durationMs - 40; offset += stepMs) {
      const t = setTimeout(() => {
        if (gen !== vibrationGeneration) return;
        void Haptics.impactAsync(
          patternId === 'GEAR_GUARD_ALARM' || intensityPct >= 80
            ? Haptics.ImpactFeedbackStyle.Heavy
            : Haptics.ImpactFeedbackStyle.Medium,
        );
      }, offset);
      vibrationTimers.push(t);
    }
  }
}

/**
 * Plays a waveform-accurate phone vibration matching Astewrist's 6 haptic patterns
 * across Android (OS-level repeating pattern), iOS (timed Taptic Engine bursts),
 * and Mobile Web (navigator.vibrate with optional repeat loop).
 */
export async function playPhoneVibrationPattern(
  patternId: HapticPatternId,
  stage: EscalationStage = 2,
  options?: PlayPhoneVibrationOptions,
): Promise<void> {
  const spec = HAPTIC_PATTERNS[patternId];
  const waveform = spec.waveformsMs[stage];
  const repeatGapMs = spec.repeatGapMs[stage];
  const intensityPct = options?.intensityPct ?? spec.baseIntensityPct[stage];
  const repeat = options?.repeat ?? false;

  // A new browser waveform replaces the old one. Sending a cancel first
  // needlessly issues two requests in the same gesture.
  if (Platform.OS === 'web') {
    vibrationGeneration += 1;
    clearVibrationTimers();
  } else {
    stopPhoneVibration();
  }
  const gen = vibrationGeneration;
  let lastStatus: VibrationStatus | undefined;
  const report = (status: VibrationStatus) => {
    if (gen !== vibrationGeneration || lastStatus === status) return;
    lastStatus = status;
    options?.onStatus?.(status);
  };

  if (Platform.OS === 'web') {
    const cycleMs = Math.max(350, getWaveformDurationMs(waveform) + repeatGapMs);
    stopWebLoop = startWebVibration(waveform, repeat ? cycleMs : null, report);
    return;
  }

  if (Platform.OS === 'android') {
    try {
      // Android Vibration.vibrate expects [waitMs, vibrateMs, pauseMs, vibrateMs, ...]
      const androidPattern = repeat ? [0, ...waveform, repeatGapMs] : [0, ...waveform];
      Vibration.vibrate(androidPattern, repeat);
      report('requested');
    } catch {
      report('blocked');
      return;
    }
    return;
  }

  // iOS: schedule timed Taptic Engine bursts synced to waveform ON segments
  const scheduleIosCycle = () => {
    if (gen !== vibrationGeneration) return;
    let cursorMs = 0;
    for (let i = 0; i < waveform.length; i++) {
      const segMs = waveform[i] ?? 0;
      if (i % 2 === 0 && segMs > 0) {
        const startOffset = cursorMs;
        const timer = setTimeout(() => {
          if (gen !== vibrationGeneration) return;
          triggerIosPulseBurst(patternId, stage, intensityPct, segMs, gen);
        }, startOffset);
        vibrationTimers.push(timer);
      }
      cursorMs += segMs;
    }
  };

  try {
    scheduleIosCycle();
    report('requested');
    if (repeat) {
      const cycleMs = Math.max(400, getWaveformDurationMs(waveform) + repeatGapMs);
      vibrationLoopInterval = setInterval(scheduleIosCycle, cycleMs);
    }
  } catch {
    report('blocked');
  }
}

/**
 * Unlocks local earbud/audio playback (call on user tap/toggle).
 */
export async function unlockLocalAlertAudio(): Promise<void> {
  await unlockEarbudAudio();
}

/**
 * Stops all active local phone vibrations and earbud toot tone loops immediately.
 */
export function stopLocalAlertOutput(): void {
  stopPhoneVibration();
  stopEarbudTone();
}

/**
 * Dispatches local alert feedback (Phone Vibration and/or Earbuds Toot sound)
 * according to the active AlertOutputMode.
 */
export async function playAlertOutput(options: PlayAlertOutputOptions): Promise<void> {
  const {
    outputMode,
    patternId,
    stage = 2,
    intensityPct,
    toneStyle = 'soft_toot',
    earbudsVolumePct = 70,
    previewOnly = false,
  } = options;

  const spec = HAPTIC_PATTERNS[patternId];
  const resolvedIntensity = intensityPct ?? spec.baseIntensityPct[stage];
  const shouldRepeat = previewOnly ? false : (options.repeat ?? spec.repeatUntilAck);

  stopEarbudTone();
  if (outputMode === 'earbuds_tone') stopPhoneVibration();

  const tasks: Promise<void>[] = [];

  if (outputMode === 'phone_vibrate' || outputMode === 'phone_and_earbuds') {
    tasks.push(
      playPhoneVibrationPattern(patternId, stage, {
        intensityPct: resolvedIntensity,
        repeat: shouldRepeat,
        onStatus: options.onVibrationStatus,
      }),
    );
  } else if (outputMode === 'wristband') {
    // Gentle single-shot local confirmation feel alongside simulated BLE wristband
    tasks.push(
      playPhoneVibrationPattern(patternId, stage, {
        intensityPct: resolvedIntensity,
        repeat: false,
      }),
    );
  }

  if (outputMode === 'earbuds_tone' || outputMode === 'phone_and_earbuds') {
    tasks.push(
      playEarbudTonePattern({
        patternId,
        stage,
        intensityPct: resolvedIntensity,
        volumePct: earbudsVolumePct,
        toneStyle,
        repeat: shouldRepeat,
      }),
    );
  }

  await Promise.all(tasks);
}

/**
 * Backwards-compatible helper for quick single-shot local haptic previews.
 */
export async function playLocalHapticPreview(
  patternId: HapticPatternId,
  stage: EscalationStage = 1,
): Promise<void> {
  await playPhoneVibrationPattern(patternId, stage, { repeat: false });
}
