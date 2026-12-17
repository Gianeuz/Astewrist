import type {
  AlertToneStyle,
  EscalationStage,
  HapticPatternId,
} from '../schemas/domain';

export type ToneOscillatorType = 'sine' | 'triangle';

export interface TonePulse {
  /** Start offset in ms from start of waveform cycle */
  startMs: number;
  /** Tone pulse duration in ms (synchronized to vibration ON segment) */
  durationMs: number;
  /** Starting frequency in Hz */
  frequencyHz: number;
  /** Ending frequency in Hz (allows gentle pitch glide on drop/battery cues) */
  endFrequencyHz: number;
  /** Normalized gain (0..1) scaled by pattern intensity */
  gain: number;
  /** Base oscillator timbre */
  waveform: ToneOscillatorType;
  /** Subtle vibrato frequency in Hz (for low-hum haptic-motor mimic) */
  vibratoHz?: number;
}

export interface ToneSchedule {
  patternId: HapticPatternId;
  stage: EscalationStage;
  toneStyle: AlertToneStyle;
  pulses: TonePulse[];
  /** Total duration of one complete rhythm cycle in ms */
  cycleDurationMs: number;
  /** Silence gap between repeating cycles in ms */
  repeatGapMs: number;
  /** Representative frequency in Hz for UI display */
  primaryFrequencyHz: number;
}

export interface HapticPatternSpec {
  id: HapticPatternId;
  /** 1-byte code transmitted over BLE GATT Haptic Command Characteristic */
  gattCode: number;
  /** Higher number preempts lower priority active alerts */
  priority: 1 | 2 | 3 | 4 | 5 | 6;
  /** Visual rhythm glyph displayed in UI ("Know every buzz") */
  glyph: string;
  /** Whether this pattern automatically steps through stages 1 -> 2 -> 3 */
  escalating: boolean;
  /** Base motor intensity (0..100) before user strength scaling */
  baseIntensityPct: Record<EscalationStage, number>;
  /** Alternating [vibrateMs, pauseMs, ...] waveform per escalation stage */
  waveformsMs: Record<EscalationStage, number[]>;
  /** Pause in ms between looping cycles when repeatUntilAck is active */
  repeatGapMs: Record<EscalationStage, number>;
  /** Earbud tone sequence frequencies per ON pulse (cycles if shorter than pulse count) */
  audioCueHz: Record<EscalationStage, number[]>;
  /** Optional glide multiplier for end of each ON pulse (1.0 = steady toot) */
  audioPitchGlide?: number;
  /** Repeating loop flag for sustained alerts until acknowledged */
  repeatUntilAck: boolean;
  titleKey: string;
  descriptionKey: string;
  previewToastKey: string;
}

export const HAPTIC_PATTERNS: Record<HapticPatternId, HapticPatternSpec> = {
  WELLNESS_NUDGE: {
    id: 'WELLNESS_NUDGE',
    gattCode: 0x01,
    priority: 1,
    glyph: '• •',
    escalating: false,
    baseIntensityPct: { 1: 45, 2: 55, 3: 65 },
    waveformsMs: {
      1: [80, 110, 80],
      2: [100, 100, 100],
      3: [120, 90, 120],
    },
    repeatGapMs: { 1: 750, 2: 700, 3: 650 },
    audioCueHz: {
      1: [520, 585],
      2: [520, 590],
      3: [540, 620],
    },
    repeatUntilAck: false,
    titleKey: 'patterns.wellness.title',
    descriptionKey: 'patterns.wellness.desc',
    previewToastKey: 'patterns.wellness.toast',
  },
  LOW_BATTERY: {
    id: 'LOW_BATTERY',
    gattCode: 0x02,
    priority: 2,
    glyph: '• •',
    escalating: false,
    baseIntensityPct: { 1: 65, 2: 65, 3: 75 },
    waveformsMs: {
      1: [120, 150, 120],
      2: [120, 150, 120],
      3: [140, 130, 140],
    },
    repeatGapMs: { 1: 800, 2: 750, 3: 700 },
    audioCueHz: {
      1: [470, 380],
      2: [470, 380],
      3: [480, 370],
    },
    audioPitchGlide: 0.96,
    repeatUntilAck: false,
    titleKey: 'patterns.lowBattery.title',
    descriptionKey: 'patterns.lowBattery.desc',
    previewToastKey: 'patterns.lowBattery.toast',
  },
  TIMER_JOB_WAKEUP: {
    id: 'TIMER_JOB_WAKEUP',
    gattCode: 0x03,
    priority: 3,
    glyph: '• ◦ • ◦ ◦',
    escalating: true,
    baseIntensityPct: { 1: 40, 2: 72, 3: 100 },
    waveformsMs: {
      1: [120, 600, 120],
      2: [180, 320, 180, 320, 180],
      3: [340, 120, 340, 120, 420],
    },
    repeatGapMs: { 1: 950, 2: 620, 3: 360 },
    audioCueHz: {
      1: [440, 465],
      2: [520, 555, 590],
      3: [620, 665, 720],
    },
    audioPitchGlide: 1.03,
    repeatUntilAck: true,
    titleKey: 'patterns.wakeup.title',
    descriptionKey: 'patterns.wakeup.desc',
    previewToastKey: 'patterns.wakeup.toast',
  },
  CONNECTION_LOST: {
    id: 'CONNECTION_LOST',
    gattCode: 0x04,
    priority: 4,
    glyph: '————',
    escalating: false,
    baseIntensityPct: { 1: 85, 2: 85, 3: 90 },
    waveformsMs: {
      1: [850],
      2: [850],
      3: [950],
    },
    repeatGapMs: { 1: 850, 2: 800, 3: 750 },
    audioCueHz: {
      1: [365],
      2: [365],
      3: [350],
    },
    audioPitchGlide: 0.84,
    repeatUntilAck: false,
    titleKey: 'patterns.connectionLost.title',
    descriptionKey: 'patterns.connectionLost.desc',
    previewToastKey: 'patterns.connectionLost.toast',
  },
  JOB_CRASH_ERROR: {
    id: 'JOB_CRASH_ERROR',
    gattCode: 0x05,
    priority: 5,
    glyph: '! ! !',
    escalating: false,
    baseIntensityPct: { 1: 95, 2: 95, 3: 100 },
    waveformsMs: {
      1: [100, 80, 100, 80, 160],
      2: [100, 80, 100, 80, 160],
      3: [120, 70, 120, 70, 200],
    },
    repeatGapMs: { 1: 580, 2: 520, 3: 460 },
    audioCueHz: {
      1: [680, 640, 520],
      2: [700, 650, 520],
      3: [740, 680, 540],
    },
    audioPitchGlide: 0.94,
    repeatUntilAck: true,
    titleKey: 'patterns.jobCrash.title',
    descriptionKey: 'patterns.jobCrash.desc',
    previewToastKey: 'patterns.jobCrash.toast',
  },
  GEAR_GUARD_ALARM: {
    id: 'GEAR_GUARD_ALARM',
    gattCode: 0x06,
    priority: 6,
    glyph: '≈≈≈≈≈',
    escalating: false,
    baseIntensityPct: { 1: 100, 2: 100, 3: 100 },
    waveformsMs: {
      1: [250, 80, 250, 80, 250],
      2: [250, 80, 250, 80, 250],
      3: [260, 70, 260, 70, 260, 70, 260],
    },
    repeatGapMs: { 1: 280, 2: 240, 3: 200 },
    audioCueHz: {
      1: [740, 590, 740],
      2: [760, 600, 760],
      3: [790, 620, 790, 620],
    },
    repeatUntilAck: true,
    titleKey: 'patterns.gearGuard.title',
    descriptionKey: 'patterns.gearGuard.desc',
    previewToastKey: 'patterns.gearGuard.toast',
  },
};

export const ORDERED_HAPTIC_PATTERNS: HapticPatternSpec[] = [
  HAPTIC_PATTERNS.WELLNESS_NUDGE,
  HAPTIC_PATTERNS.TIMER_JOB_WAKEUP,
  HAPTIC_PATTERNS.JOB_CRASH_ERROR,
  HAPTIC_PATTERNS.GEAR_GUARD_ALARM,
  HAPTIC_PATTERNS.LOW_BATTERY,
  HAPTIC_PATTERNS.CONNECTION_LOST,
];

/**
 * Total millisecond duration of one alternating [vibrateMs, pauseMs, ...] waveform cycle.
 */
export function getWaveformDurationMs(waveform: readonly number[]): number {
  return waveform.reduce((sum, segment) => sum + Math.max(0, segment), 0);
}

/**
 * Converts any Astewrist haptic waveform into a synchronized earbud audio "toot" schedule
 * so users without a wristband (or wearing earbuds) hear the exact rhythm and escalation.
 */
export function buildToneSchedule(
  patternId: HapticPatternId,
  stage: EscalationStage = 2,
  intensityPct?: number,
  toneStyle: AlertToneStyle = 'soft_toot',
): ToneSchedule {
  const spec = HAPTIC_PATTERNS[patternId];
  const waveform = spec.waveformsMs[stage];
  const baseHzList = spec.audioCueHz[stage];
  const resolvedIntensity = Math.max(
    25,
    Math.min(100, Math.round(intensityPct ?? spec.baseIntensityPct[stage])),
  );

  const stylePitchScale =
    toneStyle === 'crisp_beep' ? 1.26 : toneStyle === 'low_hum' ? 0.46 : 1.0;
  const styleOsc: ToneOscillatorType =
    toneStyle === 'soft_toot' ? (spec.priority >= 5 ? 'triangle' : 'sine') : 'triangle';
  const vibratoHz = toneStyle === 'low_hum' ? 24 : undefined;
  const glide = spec.audioPitchGlide ?? 1.0;

  const pulses: TonePulse[] = [];
  let cursorMs = 0;
  let pulseIdx = 0;

  for (let i = 0; i < waveform.length; i++) {
    const durationMs = Math.max(0, waveform[i] ?? 0);
    if (i % 2 === 0 && durationMs > 0) {
      const rawHz = baseHzList[pulseIdx % baseHzList.length] ?? 520;
      const frequencyHz = Math.max(150, Math.round(rawHz * stylePitchScale));
      const endFrequencyHz = Math.max(130, Math.round(frequencyHz * glide));
      const normalizedGain = Math.min(0.95, Math.max(0.22, (resolvedIntensity / 100) * 0.85));

      pulses.push({
        startMs: cursorMs,
        durationMs,
        frequencyHz,
        endFrequencyHz,
        gain: Number(normalizedGain.toFixed(3)),
        waveform: styleOsc,
        ...(vibratoHz ? { vibratoHz } : {}),
      });
      pulseIdx += 1;
    }
    cursorMs += durationMs;
  }

  return {
    patternId,
    stage,
    toneStyle,
    pulses,
    cycleDurationMs: cursorMs,
    repeatGapMs: spec.repeatGapMs[stage],
    primaryFrequencyHz: pulses[0]?.frequencyHz ?? Math.round(520 * stylePitchScale),
  };
}

/**
 * Scales a pattern's base motor intensity with the user's preferred wristband strength (Soft=45, Balanced=75, Strong=100).
 */
export function getScaledIntensity(
  patternId: HapticPatternId,
  stage: EscalationStage,
  userStrengthPct: number,
): number {
  const base = HAPTIC_PATTERNS[patternId].baseIntensityPct[stage];
  const clampedUser = Math.max(25, Math.min(100, userStrengthPct));
  // Critical safety alarms never drop below 65% intensity even on Soft setting
  const floor = HAPTIC_PATTERNS[patternId].priority >= 5 ? 65 : 25;
  return Math.max(floor, Math.min(100, Math.round((base * clampedUser) / 100)));
}

/**
 * Encodes a 4-byte binary command frame for the Phase 4 ESP32/nRF52 BLE GATT characteristic.
 * Byte 0: Pattern code | Byte 1: Intensity 0..100 | Byte 2: Stage 1..3 | Byte 3: Flags (bit 0 = repeat)
 */
export function encodeGattHapticFrame(
  patternId: HapticPatternId,
  intensityPct: number,
  stage: EscalationStage,
  repeat: boolean,
): Uint8Array {
  const spec = HAPTIC_PATTERNS[patternId];
  return new Uint8Array([
    spec.gattCode & 0xff,
    Math.max(0, Math.min(100, Math.round(intensityPct))) & 0xff,
    stage & 0xff,
    repeat ? 0x01 : 0x00,
  ]);
}
