import type { GearTag, GuardMode, ProximityState } from '../schemas/domain';

export interface ProximitySample {
  rssiDbm: number;
  batteryPct?: number;
  motionDetected?: boolean;
  locationLabel?: string;
}

export interface ProximityThresholds {
  enterDriftingDbm: number;
  exitDriftingDbm: number;
  enterTooFarDbm: number;
  exitTooFarDbm: number;
  samplesToDegrade: number;
  samplesToRecover: number;
  staleDisconnectMs: number;
  motionDeltaDbm: number;
}

export const GUARD_MODE_THRESHOLDS: Record<GuardMode, ProximityThresholds> = {
  leave_behind: {
    enterDriftingDbm: -72,
    exitDriftingDbm: -66,
    enterTooFarDbm: -84,
    exitTooFarDbm: -78,
    samplesToDegrade: 3,
    samplesToRecover: 2,
    staleDisconnectMs: 12_000,
    motionDeltaDbm: 18,
  },
  nap_away: {
    enterDriftingDbm: -65,
    exitDriftingDbm: -60,
    enterTooFarDbm: -76,
    exitTooFarDbm: -70,
    samplesToDegrade: 1,
    samplesToRecover: 2,
    staleDisconnectMs: 8_000,
    motionDeltaDbm: 12,
  },
};

export interface ProximityEvaluationResult {
  tag: GearTag;
  shouldTriggerAlarm: boolean;
  alarmReason: 'left_behind' | 'gear_moved' | 'disconnected' | null;
  stateChanged: boolean;
}

const EMA_ALPHA = 0.35;

function classifyCandidateState(
  current: ProximityState,
  smoothedRssi: number,
  t: ProximityThresholds,
): ProximityState {
  if (current === 'disconnected') {
    if (smoothedRssi >= t.enterDriftingDbm) return 'near';
    if (smoothedRssi >= t.enterTooFarDbm) return 'drifting';
    return 'too_far';
  }
  if (current === 'near') {
    if (smoothedRssi < t.enterTooFarDbm) return 'too_far';
    if (smoothedRssi < t.enterDriftingDbm) return 'drifting';
    return 'near';
  }
  if (current === 'drifting') {
    if (smoothedRssi > t.exitDriftingDbm) return 'near';
    if (smoothedRssi < t.enterTooFarDbm) return 'too_far';
    return 'drifting';
  }
  // current === 'too_far'
  if (smoothedRssi > t.exitDriftingDbm) return 'near';
  if (smoothedRssi > t.exitTooFarDbm) return 'drifting';
  return 'too_far';
}

function stateSeverity(s: ProximityState): number {
  switch (s) {
    case 'near':
      return 0;
    case 'drifting':
      return 1;
    case 'too_far':
      return 2;
    case 'disconnected':
      return 3;
  }
}

/**
 * Evaluates a fresh BLE RSSI/motion packet for a single Gear Tag with EMA smoothing,
 * hysteresis thresholds, consecutive-sample debouncing, and Leave-Behind vs Nap/Away policies.
 */
export function evaluateTagSample(
  tag: GearTag,
  sample: ProximitySample,
  nowMs: number,
): ProximityEvaluationResult {
  const baseT = GUARD_MODE_THRESHOLDS[tag.guardMode];
  const offset = tag.sensitivityOffsetDbm;
  const thresholds: ProximityThresholds = {
    ...baseT,
    enterDriftingDbm: baseT.enterDriftingDbm + offset,
    exitDriftingDbm: baseT.exitDriftingDbm + offset,
    enterTooFarDbm: baseT.enterTooFarDbm + offset,
    exitTooFarDbm: baseT.exitTooFarDbm + offset,
  };

  const prevSmoothed = tag.smoothedRssiDbm;
  const smoothedRssi = Math.round(
    (EMA_ALPHA * sample.rssiDbm + (1 - EMA_ALPHA) * prevSmoothed) * 10,
  ) / 10;
  const rssiJump = Math.abs(sample.rssiDbm - tag.rssiDbm);

  const candidate = classifyCandidateState(tag.proximityState, smoothedRssi, thresholds);
  let nextProximity: ProximityState = tag.proximityState;
  let pendingState = tag.pendingState;
  let pendingCount = tag.pendingCount;

  if (candidate !== tag.proximityState) {
    const isDegrading = stateSeverity(candidate) > stateSeverity(tag.proximityState);
    const required = isDegrading ? thresholds.samplesToDegrade : thresholds.samplesToRecover;
    if (pendingState === candidate) {
      pendingCount += 1;
    } else {
      pendingState = candidate;
      pendingCount = 1;
    }
    if (pendingCount >= required) {
      nextProximity = candidate;
      pendingState = null;
      pendingCount = 0;
    }
  } else {
    pendingState = null;
    pendingCount = 0;
  }

  const stateChanged = nextProximity !== tag.proximityState;
  let outOfRangeSinceMs = tag.outOfRangeSinceMs;
  let shouldTriggerAlarm = false;
  let alarmReason: ProximityEvaluationResult['alarmReason'] = null;
  let alarmActive = tag.alarmActive;

  if (nextProximity === 'near') {
    outOfRangeSinceMs = null;
    alarmActive = false;
  }

  if (tag.isGuarded) {
    if (tag.guardMode === 'nap_away') {
      // High-sensitivity anti-theft: immediate buzz on motion flag, sharp RSSI jump, or drifting/too_far
      const motionSpike = Boolean(sample.motionDetected) || rssiJump >= thresholds.motionDeltaDbm;
      if (motionSpike || nextProximity === 'drifting' || nextProximity === 'too_far') {
        if (!alarmActive) {
          shouldTriggerAlarm = true;
          alarmReason = 'gear_moved';
          alarmActive = true;
        }
        outOfRangeSinceMs = outOfRangeSinceMs ?? nowMs;
      }
    } else {
      // Leave-Behind Mode: alert when tag stays TOO_FAR past grace period
      if (nextProximity === 'too_far') {
        outOfRangeSinceMs = outOfRangeSinceMs ?? nowMs;
        const graceMs = tag.gracePeriodSec * 1000;
        if (nowMs - outOfRangeSinceMs >= graceMs && !alarmActive) {
          shouldTriggerAlarm = true;
          alarmReason = 'left_behind';
          alarmActive = true;
        }
      } else {
        outOfRangeSinceMs = null;
      }
    }
  }

  return {
    tag: {
      ...tag,
      rssiDbm: sample.rssiDbm,
      smoothedRssiDbm: smoothedRssi,
      batteryPct: sample.batteryPct ?? tag.batteryPct,
      lastSeenLocation: sample.locationLabel ?? tag.lastSeenLocation,
      lastSeenAtMs: nowMs,
      proximityState: nextProximity,
      pendingState,
      pendingCount,
      outOfRangeSinceMs,
      alarmActive,
    },
    shouldTriggerAlarm,
    alarmReason,
    stateChanged,
  };
}

/**
 * Checks whether an un-updated tag has crossed its stale disconnect window.
 */
export function evaluateTagStaleness(
  tag: GearTag,
  nowMs: number,
): ProximityEvaluationResult {
  const thresholds = GUARD_MODE_THRESHOLDS[tag.guardMode];
  if (tag.proximityState === 'disconnected') {
    return { tag, shouldTriggerAlarm: false, alarmReason: null, stateChanged: false };
  }

  if (nowMs - tag.lastSeenAtMs < thresholds.staleDisconnectMs) {
    return { tag, shouldTriggerAlarm: false, alarmReason: null, stateChanged: false };
  }

  const shouldTriggerAlarm = tag.isGuarded && !tag.alarmActive;
  return {
    tag: {
      ...tag,
      proximityState: 'disconnected',
      pendingState: null,
      pendingCount: 0,
      outOfRangeSinceMs: tag.outOfRangeSinceMs ?? nowMs,
      alarmActive: tag.isGuarded ? true : tag.alarmActive,
    },
    shouldTriggerAlarm,
    alarmReason: shouldTriggerAlarm
      ? tag.guardMode === 'nap_away'
        ? 'gear_moved'
        : 'disconnected'
      : null,
    stateChanged: true,
  };
}
