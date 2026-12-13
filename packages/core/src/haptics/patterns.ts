import type { EscalationStage, HapticPatternId } from '../schemas/domain';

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
