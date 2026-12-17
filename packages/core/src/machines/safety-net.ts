import type {
  AlertOutputMode,
  BandDevice,
  GearTag,
  HapticPatternId,
  TrackedJob,
} from '../schemas/domain';

export type ProtectionHealthStatus = 'protected' | 'unpaired' | 'warning' | 'lapse' | 'off';

export interface SafetyNetIssue {
  id: string;
  code: 'band_disconnected' | 'low_battery_band' | 'low_battery_tag' | 'low_battery_laptop' | 'job_heartbeat_lost';
  title: string;
  subtitle: string;
  severity: 'warning' | 'critical';
  patternId: HapticPatternId;
  deviceOrJobId: string;
}

export interface SafetyNetSummary {
  status: ProtectionHealthStatus;
  issues: SafetyNetIssue[];
  nearbyGuardedTags: number;
  totalGuardedTags: number;
}

export interface SafetyNetCooldownMap {
  [issueKey: string]: number;
}

export const BAND_DISCONNECT_LAPSE_MS = 20_000;
export const JOB_HEARTBEAT_LOST_MS = 45_000;
export const LOW_BATTERY_THRESHOLD_PCT = 20;
export const LOW_BATTERY_COOLDOWN_MS = 4 * 60 * 60 * 1000; // 4 hours

export interface SafetyNetInput {
  protectionEnabled: boolean;
  alertOutputMode?: AlertOutputMode;
  band: BandDevice;
  tags: GearTag[];
  activeJob: TrackedJob | null;
  nowMs: number;
  cooldowns: SafetyNetCooldownMap;
}

export interface SafetyNetEvaluation {
  summary: SafetyNetSummary;
  newlyTriggeredIssues: SafetyNetIssue[];
  nextCooldowns: SafetyNetCooldownMap;
  jobTimedOut: boolean;
}

/**
 * Evaluates the Safety Net across Astewrist Band BLE connectivity, Band/Tag/Laptop batteries,
 * and active CLI/SSH job heartbeats, with cooldown deduplication so students aren't buzzed repeatedly.
 */
export function evaluateSafetyNet(input: SafetyNetInput): SafetyNetEvaluation {
  const { protectionEnabled, band, tags, activeJob, nowMs } = input;
  const alertOutputMode: AlertOutputMode = input.alertOutputMode ?? 'wristband';
  const requiresWristband = alertOutputMode === 'wristband';
  const nextCooldowns: SafetyNetCooldownMap = { ...input.cooldowns };
  const issues: SafetyNetIssue[] = [];
  const newlyTriggeredIssues: SafetyNetIssue[] = [];
  let jobTimedOut = false;

  const guardedTags = tags.filter((t) => t.isGuarded);
  const nearbyGuardedTags = guardedTags.filter((t) => t.proximityState === 'near').length;

  if (!protectionEnabled) {
    return {
      summary: {
        status: 'off',
        issues: [],
        nearbyGuardedTags,
        totalGuardedTags: guardedTags.length,
      },
      newlyTriggeredIssues: [],
      nextCooldowns,
      jobTimedOut: false,
    };
  }

  const recordIssue = (issue: SafetyNetIssue, cooldownMs: number) => {
    issues.push(issue);
    const lastFired = nextCooldowns[issue.id];
    if (lastFired === undefined || nowMs - lastFired >= cooldownMs) {
      newlyTriggeredIssues.push(issue);
      nextCooldowns[issue.id] = nowMs;
    }
  };

  // 1. Astewrist Band link watchdog (skipped when user intentionally uses Phone Vibration / Earbuds Toot)
  const bandMissing = requiresWristband && band.connectionState !== 'connected';
  if (bandMissing && band.connectionState === 'disconnected' && band.disconnectedSinceMs !== null) {
    const downMs = nowMs - band.disconnectedSinceMs;
    if (downMs >= BAND_DISCONNECT_LAPSE_MS) {
      recordIssue(
        {
          id: `band-disconnect:${band.id}`,
          code: 'band_disconnected',
          title: 'Wristband disconnected',
          subtitle: 'Your Astewrist Band is not connected, so vibration alerts may not reach you.',
          severity: 'critical',
          patternId: 'CONNECTION_LOST',
          deviceOrJobId: band.id,
        },
        60_000,
      );
    }
  } else {
    delete nextCooldowns[`band-disconnect:${band.id}`];
  }

  // 2. Band low battery (only relevant in BLE Wristband mode)
  if (requiresWristband && band.connectionState === 'connected' && band.batteryPct < LOW_BATTERY_THRESHOLD_PCT) {
    recordIssue(
      {
        id: `low-batt:band:${band.id}`,
        code: 'low_battery_band',
        title: 'Astewrist Band battery low',
        subtitle: `Band is at ${band.batteryPct}%. Charge soon before your next session.`,
        severity: 'warning',
        patternId: 'LOW_BATTERY',
        deviceOrJobId: band.id,
      },
      LOW_BATTERY_COOLDOWN_MS,
    );
  } else {
    delete nextCooldowns[`low-batt:band:${band.id}`];
  }

  // 3. Gear Tag low batteries
  for (const tag of tags) {
    const key = `low-batt:tag:${tag.id}`;
    if (tag.batteryPct < LOW_BATTERY_THRESHOLD_PCT) {
      recordIssue(
        {
          id: key,
          code: 'low_battery_tag',
          title: `${tag.name} tag battery low`,
          subtitle: `${tag.name} tag is at ${tag.batteryPct}%. Replace or recharge soon.`,
          severity: 'warning',
          patternId: 'LOW_BATTERY',
          deviceOrJobId: tag.id,
        },
        LOW_BATTERY_COOLDOWN_MS,
      );
    } else {
      delete nextCooldowns[key];
    }
  }

  // 4. Laptop battery & CLI/SSH job heartbeat watchdog
  if (activeJob) {
    if (
      activeJob.laptopBatteryPct !== null &&
      activeJob.laptopBatteryPct < LOW_BATTERY_THRESHOLD_PCT
    ) {
      recordIssue(
        {
          id: `low-batt:laptop:${activeJob.hostName}`,
          code: 'low_battery_laptop',
          title: `Laptop battery low (${activeJob.hostName})`,
          subtitle: `${activeJob.hostName} dropped to ${activeJob.laptopBatteryPct}% during ${activeJob.label}.`,
          severity: 'warning',
          patternId: 'LOW_BATTERY',
          deviceOrJobId: activeJob.id,
        },
        LOW_BATTERY_COOLDOWN_MS,
      );
    }

    if (activeJob.status === 'running' || activeJob.status === 'finishing') {
      const staleMs = nowMs - activeJob.lastHeartbeatAtMs;
      if (staleMs >= JOB_HEARTBEAT_LOST_MS) {
        jobTimedOut = true;
        recordIssue(
          {
            id: `job-heartbeat:${activeJob.id}`,
            code: 'job_heartbeat_lost',
            title: `Laptop / SSH heartbeat lost`,
            subtitle: `No heartbeat from ${activeJob.hostName} for ${Math.round(staleMs / 1000)}s during ${activeJob.label}.`,
            severity: 'critical',
            patternId: 'CONNECTION_LOST',
            deviceOrJobId: activeJob.id,
          },
          60_000,
        );
      }
    }
  }

  const hasCritical = issues.some((i) => i.severity === 'critical');
  const hasWarning = issues.some((i) => i.severity === 'warning');
  const status: ProtectionHealthStatus = hasCritical
    ? 'lapse'
    : bandMissing
      ? 'unpaired'
      : hasWarning ? 'warning' : 'protected';

  return {
    summary: {
      status,
      issues,
      nearbyGuardedTags,
      totalGuardedTags: guardedTags.length,
    },
    newlyTriggeredIssues,
    nextCooldowns,
    jobTimedOut,
  };
}
