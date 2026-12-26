import { describe, expect, it } from 'vitest';
import {
  CliJobEventSchema,
  HAPTIC_PATTERNS,
  OvernightPresetSchema,
  SessionConfigSchema,
  TRANSLATIONS,
  alertEngineReducer,
  buildToneSchedule,
  createInitialAlertEngineState,
  createInitialSessionState,
  encodeGattHapticFrame,
  evaluateSafetyNet,
  getScaledIntensity,
  getTopActiveAlert,
  getWaveformDurationMs,
  resolveEffectiveAlertOutput,
  sessionReducer,
  t,
  type BandDevice,
  type SessionConfig,
} from '../index';

function makeBand(overrides?: Partial<BandDevice>): BandDevice {
  return {
    id: 'band-01',
    name: 'Astewrist Band',
    connectionState: 'connected',
    batteryPct: 84,
    rssiDbm: -48,
    lastSyncedAtMs: 1_000,
    disconnectedSinceMs: null,
    firmwareVersion: '1.0.0-sim',
    ...overrides,
  };
}

describe('Haptic patterns & GATT encoding', () => {
  it('encodes 4-byte GATT frame with scaled safety floor', () => {
    const alarmIntensity = getScaledIntensity('FIND_WRISTBAND', 3, 30);
    expect(alarmIntensity).toBeGreaterThanOrEqual(65);
    const frame = encodeGattHapticFrame('JOB_CRASH_ERROR', 95, 3, true);
    expect(Array.from(frame)).toEqual([HAPTIC_PATTERNS.JOB_CRASH_ERROR.gattCode, 95, 3, 1]);
  });

  it('preserves the wristband finder command on existing hardware', () => {
    expect(Array.from(encodeGattHapticFrame('FIND_WRISTBAND', 100, 3, false))).toEqual([6, 100, 3, 0]);
    expect(t('en', HAPTIC_PATTERNS.FIND_WRISTBAND.titleKey)).toBe('Find My Wristband');
  });

  it('provides EN and FIL translations', () => {
    expect(t('en', 'brand.name')).toBe('ASTEWRIST');
    expect(t('en', 'brand.tagline')).toBe('Focus on what matters.');
    expect(t('fil', 'brand.tagline')).toBe(t('en', 'brand.tagline'));
    expect(t('fil', 'action.imAwake')).toBe('Gising na ako');
    expect(t('en', 'output.earbuds_tone')).toBe('Earbuds Chime');
    expect(t('fil', 'output.phone_vibrate')).toBe('Phone Vibration');
  });

  it('builds earbud tone schedules synchronized to haptic waveforms and escalating stages', () => {
    const s1 = buildToneSchedule('TIMER_JOB_WAKEUP', 1, 40, 'soft_toot');
    const s3 = buildToneSchedule('TIMER_JOB_WAKEUP', 3, 100, 'soft_toot');
    expect(s1.pulses).toHaveLength(2);
    expect(s3.pulses).toHaveLength(3);
    expect(s1.cycleDurationMs).toBe(getWaveformDurationMs(HAPTIC_PATTERNS.TIMER_JOB_WAKEUP.waveformsMs[1]));
    expect(s3.primaryFrequencyHz).toBeGreaterThan(s1.primaryFrequencyHz);
    expect(s3.pulses[0]!.gain).toBeGreaterThan(s1.pulses[0]!.gain);
    expect(s3.repeatGapMs).toBeLessThan(s1.repeatGapMs);

    const lowHum = buildToneSchedule('CONNECTION_LOST', 2, 85, 'low_hum');
    expect(lowHum.pulses).toHaveLength(1);
    expect(lowHum.pulses[0]!.durationMs).toBe(850);
    expect(lowHum.pulses[0]!.vibratoHz).toBeGreaterThan(0);
    expect(lowHum.pulses[0]!.frequencyHz).toBeLessThan(300);
  });
});

describe('Escalation Engine (priority preemption + tap confirm + phone fallback)', () => {
  it('prefers the newest equal-priority alert and keeps list order on exact ties', () => {
    let state = createInitialAlertEngineState();
    for (const [id, time] of [['first', 2000], ['second', 2000], ['older', 1000]] as const) {
      state = alertEngineReducer(
        state,
        {
          type: 'TRIGGER_ALERT',
          id,
          patternId: 'TIMER_JOB_WAKEUP',
          title: 'Reminder',
          subtitle: 'Check in',
          confirmLabel: 'Done',
          sourceType: 'session',
          sourceId: id,
        },
        time,
      ).state;
    }
    for (const id of ['second', 'first', 'older']) {
      expect(getTopActiveAlert(state)?.id).toBe(id);
      expect(state.activeAlertId).toBe(id);
      state = alertEngineReducer(state, { type: 'ACKNOWLEDGE_TOP', ackSource: 'phone_ui' }, 3000).state;
    }
    expect(getTopActiveAlert(state)).toBeNull();
    expect(state.activeAlertId).toBeNull();
  });

  it('preempts lower priority wellness nudge when job alarm fires and restores after tap', () => {
    let state = createInitialAlertEngineState();

    // 1. Trigger low-priority wellness nudge
    const r1 = alertEngineReducer(
      state,
      {
        type: 'TRIGGER_ALERT',
        id: 'a-wellness',
        patternId: 'WELLNESS_NUDGE',
        title: 'Eye Break',
        subtitle: '20-20-20',
        confirmLabel: 'Break taken',
        sourceType: 'session',
      },
      1_000,
    );
    state = r1.state;
    expect(getTopActiveAlert(state)?.id).toBe('a-wellness');

    // 2. High-priority Job Crash Alarm preempts it immediately
    const r2 = alertEngineReducer(
      state,
      {
        type: 'TRIGGER_ALERT',
        id: 'a-job',
        patternId: 'JOB_CRASH_ERROR',
        title: 'Job crashed',
        subtitle: 'Build failed',
        confirmLabel: 'Dismiss',
        sourceType: 'job',
        sourceId: 'job-1',
      },
      2_000,
    );
    state = r2.state;
    expect(getTopActiveAlert(state)?.id).toBe('a-job');
    expect(r2.effects.some((e) => e.type === 'PLAY_HAPTIC' && e.patternId === 'JOB_CRASH_ERROR')).toBe(true);

    // 3. Wristband tap acknowledges the top-priority job alarm and resumes the queued nudge
    const r3 = alertEngineReducer(
      state,
      { type: 'ACKNOWLEDGE_TOP', ackSource: 'wristband_tap' },
      3_000,
    );
    state = r3.state;
    expect(getTopActiveAlert(state)?.id).toBe('a-wellness');
    expect(r3.effects.some((e) => e.type === 'PLAY_HAPTIC' && e.patternId === 'WELLNESS_NUDGE')).toBe(true);
  });

  it('escalates Stages 1 -> 2 -> 3 -> Phone Fallback on unacknowledged ticks', () => {
    let state = createInitialAlertEngineState();
    state = alertEngineReducer(
      state,
      {
        type: 'TRIGGER_ALERT',
        id: 'a-wake',
        patternId: 'TIMER_JOB_WAKEUP',
        title: 'Power nap ending',
        subtitle: 'Wake up',
        confirmLabel: "I'm awake",
        sourceType: 'session',
      },
      0,
    ).state;

    expect(getTopActiveAlert(state)?.stage).toBe(1);

    const pending = alertEngineReducer(state, { type: 'TICK' }, 29_999);
    expect(pending.state).toBe(state);
    expect(pending.effects).toEqual([]);

    // After 30s -> Stage 2
    state = alertEngineReducer(state, { type: 'TICK' }, 30_000).state;
    expect(getTopActiveAlert(state)?.stage).toBe(2);

    // After another 30s -> Stage 3
    state = alertEngineReducer(state, { type: 'TICK' }, 60_000).state;
    expect(getTopActiveAlert(state)?.stage).toBe(3);

    // After 45s at Stage 3 -> Phone Fallback
    expect(alertEngineReducer(state, { type: 'TICK' }, 104_999).state).toBe(state);
    const rFallback = alertEngineReducer(state, { type: 'TICK' }, 105_000);
    expect(getTopActiveAlert(rFallback.state)?.status).toBe('escalated_phone');
    expect(
      rFallback.effects.some(
        (e) =>
          e.type === 'NOTIFY_PHONE_FALLBACK' &&
          e.reason === 'unacknowledged_timeout' &&
          e.patternId === 'TIMER_JOB_WAKEUP' &&
          e.stage === 3,
      ),
    ).toBe(true);
    const afterFallback = alertEngineReducer(rFallback.state, { type: 'TICK' }, 150_000);
    expect(afterFallback.state).toBe(rFallback.state);
    expect(afterFallback.effects).toEqual([]);
  });

  it('routes alerts directly to phone vibration or earbud chimes without a connected wristband', () => {
    let state = createInitialAlertEngineState({
      bandConnection: 'disconnected',
      alertOutputMode: 'earbuds_tone',
    });

    const triggered = alertEngineReducer(
      state,
      {
        type: 'TRIGGER_ALERT',
        id: 'a-earbuds-oom',
        patternId: 'JOB_CRASH_ERROR',
        title: 'CUDA OOM',
        subtitle: 'Exit 137',
        confirmLabel: 'Checking error',
        sourceType: 'job',
      },
      1_000,
    );
    state = triggered.state;

    expect(getTopActiveAlert(state)?.status).toBe('active');
    expect(
      triggered.effects.some(
        (e) =>
          e.type === 'PLAY_HAPTIC' &&
          e.patternId === 'JOB_CRASH_ERROR' &&
          e.outputMode === 'earbuds_tone',
      ),
    ).toBe(true);

    // Switching output mode mid-alert cleanly stops previous output and replays on phone_vibrate
    const switched = alertEngineReducer(
      state,
      { type: 'SET_PREFERENCES', alertOutputMode: 'phone_vibrate' },
      2_000,
    );
    expect(switched.effects.some((e) => e.type === 'STOP_HAPTIC')).toBe(true);
    expect(
      switched.effects.some(
        (e) => e.type === 'PLAY_HAPTIC' && e.outputMode === 'phone_vibrate',
      ),
    ).toBe(true);
  });
});

describe('Active Session State Machine', () => {
  it('runs Deep Work eye break and escalates through stages as timer approaches 0', () => {
    const config: SessionConfig = {
      mode: 'deep_work',
      title: 'Algorithms Problem Set',
      durationMinutes: 50,
      eyeBreakIntervalMin: 20,
      hydrationIntervalMin: 45,
      silentOnly: true,
      leadStage1Min: 10,
      leadStage2Min: 5,
      leadStage3Min: 1,
    };

    let state = createInitialSessionState();
    state = sessionReducer(state, { type: 'START_SESSION', id: 's-1', config }, 0).state;
    expect(state.status).toBe('active');

    // At 20 min -> 20-20-20 Eye break wellness nudge
    const eyeTick = sessionReducer(state, { type: 'TICK' }, 20 * 60_000);
    state = eyeTick.state;
    expect(
      eyeTick.effects.some((e) => e.type === 'TRIGGER_ALERT' && e.patternId === 'WELLNESS_NUDGE'),
    ).toBe(true);

    // Confirm break taken via wristband tap
    state = sessionReducer(
      state,
      { type: 'CONFIRM_SESSION_ALERT', confirmationLabel: 'Break taken', via: 'wristband_tap' },
      20 * 60_000 + 5_000,
    ).state;
    expect(state.status).toBe('active');

    // At 40 min (10 min left) -> Stage 1 escalating wakeup alert
    const s1Tick = sessionReducer(state, { type: 'TICK' }, 40 * 60_000);
    state = s1Tick.state;
    expect(state.currentEscalationStage).toBe(1);
    expect(
      s1Tick.effects.some((e) => e.type === 'TRIGGER_ALERT' && e.patternId === 'TIMER_JOB_WAKEUP'),
    ).toBe(true);

    // At 49 min (1 min left) -> advances to Stage 3
    const s3Tick = sessionReducer(state, { type: 'TICK' }, 49 * 60_000);
    expect(s3Tick.state.currentEscalationStage).toBe(3);
  });

  it('handles Build/ML Watch CLI crash event with JOB_CRASH_ERROR', () => {
    const payload = CliJobEventSchema.parse({
      jobId: 'job-123',
      event: 'job.crashed',
      command: 'python train.py',
      label: 'ResNet50 Fine-tune',
      hostName: 'thinkpad-arch',
      exitCode: 137,
      errorSummary: 'RuntimeError: CUDA out of memory',
    });

    const state = sessionReducer(
      createInitialSessionState(),
      {
        type: 'START_SESSION',
        id: 's-ml',
        config: {
          mode: 'build_ml_watch',
          title: 'ML Watch',
          durationMinutes: 60,
          eyeBreakIntervalMin: 20,
          hydrationIntervalMin: 45,
          silentOnly: true,
          leadStage1Min: 10,
          leadStage2Min: 5,
          leadStage3Min: 1,
        },
      },
      1_000,
    ).state;

    const res = sessionReducer(state, { type: 'CLI_JOB_EVENT', payload }, 5_000);
    const finished = sessionReducer(state, { type: 'TICK' }, 3_601_000).state;
    const late = sessionReducer(finished, { type: 'CLI_JOB_EVENT', payload }, 3_605_000);
    expect(late.state.status).toBe('completed');
    expect(late.effects).toEqual(res.effects);
    expect(res.state.activeJob?.status).toBe('crashed');
    expect(
      res.effects.some((e) => e.type === 'TRIGGER_ALERT' && e.patternId === 'JOB_CRASH_ERROR'),
    ).toBe(true);
  });
});

describe('Safety Net Heartbeat & Reliability Monitor', () => {
  it('does not invent a link loss or battery reading before pairing', () => {
    const check = (band: BandDevice) => evaluateSafetyNet({
      protectionEnabled: true, band, activeJob: null, nowMs: 100_000, cooldowns: {},
    });
    for (const connectionState of ['disconnected', 'scanning', 'connecting'] as const) {
      const result = check(makeBand({ connectionState, batteryPct: 0 }));
      expect(result.summary.status).toBe('unpaired');
      expect(result.newlyTriggeredIssues).toEqual([]);
    }
    const connected = check(makeBand({ batteryPct: 10 }));
    expect(connected.newlyTriggeredIssues.map((issue) => issue.code)).toEqual(['low_battery_band']);
    const dropped = check(makeBand({ connectionState: 'disconnected', disconnectedSinceMs: 0, batteryPct: 10 }));
    expect(dropped.newlyTriggeredIssues.map((issue) => issue.code)).toEqual(['band_disconnected']);
  });

  it('detects band disconnect lapse, low battery with cooldown, and lost CLI job heartbeat', () => {
    const band = makeBand({
      connectionState: 'disconnected',
      disconnectedSinceMs: 0,
      batteryPct: 16,
    });
    const job = {
      id: 'job-1',
      command: 'python train.py',
      label: 'YOLO Train',
      hostName: 'lab-gpu-01',
      status: 'running' as const,
      progressPct: 44,
      etaSeconds: 600,
      exitCode: null,
      errorSummary: null,
      laptopBatteryPct: 18,
      startedAtMs: 0,
      lastHeartbeatAtMs: 0,
      endedAtMs: null,
    };

    const first = evaluateSafetyNet({
      protectionEnabled: true,
      band,
      activeJob: job,
      nowMs: 50_000,
      cooldowns: {},
    });

    expect(first.summary.status).toBe('lapse');
    expect(first.jobTimedOut).toBe(true);
    expect(first.newlyTriggeredIssues.map((i) => i.code)).toEqual(
      expect.arrayContaining([
        'band_disconnected',
        'low_battery_laptop',
        'job_heartbeat_lost',
      ]),
    );

    // Re-evaluating 5 seconds later respects cooldown and does NOT re-trigger duplicate alerts
    const second = evaluateSafetyNet({
      protectionEnabled: true,
      band,
      activeJob: job,
      nowMs: 55_000,
      cooldowns: first.nextCooldowns,
    });
    expect(second.newlyTriggeredIssues).toHaveLength(0);
  });

  it('skips wristband disconnect and band battery lapses in phone/earbuds no-wristband modes', () => {
    const band = makeBand({
      connectionState: 'disconnected',
      disconnectedSinceMs: 0,
      batteryPct: 10,
    });

    const res = evaluateSafetyNet({
      protectionEnabled: true,
      alertOutputMode: 'phone_and_earbuds',
      band,
      activeJob: null,
      nowMs: 60_000,
      cooldowns: {},
    });

    expect(res.summary.status).toBe('protected');
    expect(res.summary.issues).toHaveLength(0);
    expect(res.newlyTriggeredIssues).toHaveLength(0);
  });
});

describe('Effective Alert Output Resolver (single source of truth)', () => {
  it('forces Quiz/Exam with Earbuds Chime to silent phone vibration on vibration-capable web', () => {
    const out = resolveEffectiveAlertOutput({
      selectedOutput: 'earbuds_tone',
      sessionMode: 'lab_exam',
      silentOnly: true,
      bandConnection: 'disconnected',
      phoneFallbackEnabled: true,
      platform: 'web',
      webVibrationSupported: true,
      webTabHidden: false,
    });

    expect(out).toEqual({
      effectiveChannel: 'phone_vibrate',
      willPlayAudio: false,
      willVibratePhone: true,
      willBuzzWristband: false,
      isSilentExam: true,
      usesFallback: true,
      canDeliverNow: true,
      needsVisibleTab: true,
      vibrationUnavailable: false,
      reason: 'silent_exam_phone_vibrate',
    });
  });

  it('preserves connected wristband during Quiz/Exam and non-exam sessions', () => {
    const examBand = resolveEffectiveAlertOutput({
      selectedOutput: 'wristband',
      sessionMode: 'lab_exam',
      bandConnection: 'connected',
      phoneFallbackEnabled: true,
      platform: 'web',
      webVibrationSupported: false,
    });
    expect(examBand.effectiveChannel).toBe('wristband');
    expect(examBand.willBuzzWristband).toBe(true);
    expect(examBand.willPlayAudio).toBe(false);
    expect(examBand.usesFallback).toBe(false);
    expect(examBand.canDeliverNow).toBe(true);
    expect(examBand.needsVisibleTab).toBe(false);
    expect(examBand.reason).toBe('silent_exam_band');

    const focusBand = resolveEffectiveAlertOutput({
      selectedOutput: 'wristband',
      sessionMode: 'deep_work',
      bandConnection: 'connected',
      phoneFallbackEnabled: true,
      platform: 'android',
    });
    expect(focusBand.effectiveChannel).toBe('wristband');
    expect(focusBand.willBuzzWristband).toBe(true);
    expect(focusBand.isSilentExam).toBe(false);
    expect(focusBand.reason).toBe('connected_band');
  });

  it('handles disconnected wristband fallback honestly across exam and non-exam modes', () => {
    const examFallback = resolveEffectiveAlertOutput({
      selectedOutput: 'wristband',
      sessionMode: 'lab_exam',
      bandConnection: 'disconnected',
      phoneFallbackEnabled: true,
      platform: 'android',
    });
    expect(examFallback.effectiveChannel).toBe('phone_vibrate');
    expect(examFallback.willPlayAudio).toBe(false);
    expect(examFallback.willVibratePhone).toBe(true);
    expect(examFallback.usesFallback).toBe(true);
    expect(examFallback.reason).toBe('silent_exam_phone_vibrate');

    const examNoFallback = resolveEffectiveAlertOutput({
      selectedOutput: 'wristband',
      sessionMode: 'lab_exam',
      bandConnection: 'disconnected',
      phoneFallbackEnabled: false,
      platform: 'android',
    });
    expect(examNoFallback.effectiveChannel).toBe('visual_only');
    expect(examNoFallback.canDeliverNow).toBe(false);
    expect(examNoFallback.reason).toBe('band_disconnected_no_fallback');

    const focusFallback = resolveEffectiveAlertOutput({
      selectedOutput: 'wristband',
      sessionMode: 'deep_work',
      bandConnection: 'disconnected',
      phoneFallbackEnabled: true,
      platform: 'web',
      webVibrationSupported: true,
    });
    expect(focusFallback.effectiveChannel).toBe('phone_and_earbuds');
    expect(focusFallback.willPlayAudio).toBe(true);
    expect(focusFallback.willVibratePhone).toBe(true);
    expect(focusFallback.usesFallback).toBe(true);
    expect(focusFallback.needsVisibleTab).toBe(true);
    expect(focusFallback.reason).toBe('band_disconnected_fallback');

    const focusFallbackNoVib = resolveEffectiveAlertOutput({
      selectedOutput: 'wristband',
      sessionMode: 'deep_work',
      bandConnection: 'disconnected',
      phoneFallbackEnabled: true,
      platform: 'web',
      webVibrationSupported: false,
    });
    expect(focusFallbackNoVib.effectiveChannel).toBe('earbuds_tone');
    expect(focusFallbackNoVib.willPlayAudio).toBe(true);
    expect(focusFallbackNoVib.willVibratePhone).toBe(false);
    expect(focusFallbackNoVib.usesFallback).toBe(true);
    expect(focusFallbackNoVib.vibrationUnavailable).toBe(true);
    expect(focusFallbackNoVib.reason).toBe('band_disconnected_fallback');

    const focusNoFallback = resolveEffectiveAlertOutput({
      selectedOutput: 'wristband',
      sessionMode: 'deep_work',
      bandConnection: 'disconnected',
      phoneFallbackEnabled: false,
      platform: 'web',
    });
    expect(focusNoFallback.effectiveChannel).toBe('visual_only');
    expect(focusNoFallback.canDeliverNow).toBe(false);
    expect(focusNoFallback.reason).toBe('band_disconnected_no_fallback');
  });

  it('degrades unavailable or blocked web vibration to visual_only and flags hidden web tabs', () => {
    const examNoVib = resolveEffectiveAlertOutput({
      selectedOutput: 'earbuds_tone',
      sessionMode: 'lab_exam',
      bandConnection: 'disconnected',
      phoneFallbackEnabled: true,
      platform: 'web',
      webVibrationSupported: false,
    });
    expect(examNoVib.effectiveChannel).toBe('visual_only');
    expect(examNoVib.willPlayAudio).toBe(false);
    expect(examNoVib.willVibratePhone).toBe(false);
    expect(examNoVib.vibrationUnavailable).toBe(true);
    expect(examNoVib.canDeliverNow).toBe(false);
    expect(examNoVib.reason).toBe('silent_exam_visual_only');

    const phoneBlocked = resolveEffectiveAlertOutput({
      selectedOutput: 'phone_vibrate',
      sessionMode: 'deep_work',
      bandConnection: 'disconnected',
      phoneFallbackEnabled: true,
      platform: 'web',
      webVibrationSupported: true,
      vibrationStatus: 'blocked',
    });
    expect(phoneBlocked.effectiveChannel).toBe('visual_only');
    expect(phoneBlocked.vibrationUnavailable).toBe(true);
    expect(phoneBlocked.canDeliverNow).toBe(false);
    expect(phoneBlocked.reason).toBe('web_vibration_unavailable');

    const hiddenTab = resolveEffectiveAlertOutput({
      selectedOutput: 'phone_vibrate',
      sessionMode: 'lab_exam',
      bandConnection: 'disconnected',
      phoneFallbackEnabled: true,
      platform: 'web',
      webVibrationSupported: true,
      webTabHidden: true,
    });
    expect(hiddenTab.effectiveChannel).toBe('phone_vibrate');
    expect(hiddenTab.willVibratePhone).toBe(true);
    expect(hiddenTab.needsVisibleTab).toBe(true);
    expect(hiddenTab.canDeliverNow).toBe(false);

    const hiddenByStatus = resolveEffectiveAlertOutput({
      selectedOutput: 'phone_vibrate',
      sessionMode: 'deep_work',
      bandConnection: 'disconnected',
      phoneFallbackEnabled: true,
      platform: 'web',
      webVibrationSupported: true,
      vibrationStatus: 'hidden',
    });
    expect(hiddenByStatus.effectiveChannel).toBe('phone_vibrate');
    expect(hiddenByStatus.needsVisibleTab).toBe(true);
    expect(hiddenByStatus.canDeliverNow).toBe(false);

    const bothNoVib = resolveEffectiveAlertOutput({
      selectedOutput: 'phone_and_earbuds',
      sessionMode: 'deep_work',
      bandConnection: 'disconnected',
      phoneFallbackEnabled: true,
      platform: 'web',
      webVibrationSupported: false,
    });
    expect(bothNoVib.effectiveChannel).toBe('earbuds_tone');
    expect(bothNoVib.willPlayAudio).toBe(true);
    expect(bothNoVib.willVibratePhone).toBe(false);
    expect(bothNoVib.vibrationUnavailable).toBe(true);
    expect(bothNoVib.canDeliverNow).toBe(true);
    expect(bothNoVib.reason).toBe('selected_phone_and_earbuds');
  });

  it('keeps EN and FIL translation keys in parity and validates overnightPreset schema', () => {
    expect(Object.keys(TRANSLATIONS.fil).sort()).toEqual(Object.keys(TRANSLATIONS.en).sort());
    expect(t('en', 'mode.lab_exam.homeLabel')).toBe('Exam timer');
    expect(t('fil', 'mode.lab_exam.homeLabel')).toBe('Timer ng exam');
    expect(t('en', 'alertOut.examPhoneVibrate')).toBe('Exam timer · phone vibration only');
    expect(t('fil', 'overnight.tomorrow')).toBe('Bukas');
    expect(OvernightPresetSchema.parse('power_nap')).toBe('power_nap');
    expect(
      SessionConfigSchema.parse({
        mode: 'hackathon_overnight',
        title: 'Power nap',
        durationMinutes: 25,
        overnightPreset: 'power_nap',
      }).overnightPreset,
    ).toBe('power_nap');
  });
});
