import type {
  CliJobEvent,
  EscalationStage,
  HapticPatternId,
  SessionConfig,
  TrackedJob,
} from '../schemas/domain';

export type SessionLifecycleStatus =
  'idle' | 'active' | 'paused' | 'alerting' | 'completed' | 'ended_early';

export interface ActiveSessionState {
  id: string | null;
  status: SessionLifecycleStatus;
  config: SessionConfig | null;
  startedAtMs: number | null;
  targetEndAtMs: number | null;
  pausedAtMs: number | null;
  totalPausedMs: number;
  elapsedSec: number;
  remainingSec: number;
  breakSec?: number;
  blockSec?: number;
  currentEscalationStage: EscalationStage | null;
  lastEyeBreakAtMs: number | null;
  lastHydrationAtMs: number | null;
  triggeredStage1: boolean;
  triggeredStage2: boolean;
  triggeredStage3: boolean;
  activeJob: TrackedJob | null;
  lastConfirmationMessage: string | null;
}

export type SessionEvent =
  | { type: 'START_SESSION'; id: string; config: SessionConfig; initialJob?: TrackedJob | null }
  | { type: 'PAUSE_SESSION' }
  | { type: 'RESUME_SESSION' }
  | { type: 'TICK' }
  | { type: 'FAST_FORWARD_SECONDS'; seconds: number }
  | { type: 'CLI_JOB_EVENT'; payload: CliJobEvent }
  | { type: 'CONFIRM_SESSION_ALERT'; confirmationLabel: string; via: 'wristband_tap' | 'phone_ui' }
  | { type: 'END_SESSION' };

export type SessionEffect =
  | {
      type: 'TRIGGER_ALERT';
      patternId: HapticPatternId;
      title: string;
      subtitle: string;
      confirmLabel: string;
      initialStage: EscalationStage;
      sourceType: 'session' | 'job';
      sourceId: string;
    }
  | {
      type: 'ADVANCE_ALERT_STAGE';
      stage: EscalationStage;
    }
  | {
      type: 'LOG_ACTIVITY';
      category: 'sessions' | 'jobs';
      title: string;
      subtitle: string;
      severity: 'info' | 'success' | 'warning' | 'critical';
    };

export interface SessionReducerResult {
  state: ActiveSessionState;
  effects: SessionEffect[];
}

export function createInitialSessionState(): ActiveSessionState {
  return {
    id: null,
    status: 'idle',
    config: null,
    startedAtMs: null,
    targetEndAtMs: null,
    pausedAtMs: null,
    totalPausedMs: 0,
    elapsedSec: 0,
    remainingSec: 0,
    currentEscalationStage: null,
    lastEyeBreakAtMs: null,
    lastHydrationAtMs: null,
    triggeredStage1: false,
    triggeredStage2: false,
    triggeredStage3: false,
    activeJob: null,
    lastConfirmationMessage: null,
  };
}

export function sessionReducer(
  state: ActiveSessionState,
  event: SessionEvent,
  nowMs: number,
): SessionReducerResult {
  const effects: SessionEffect[] = [];

  switch (event.type) {
    case 'START_SESSION': {
      const { durationMinutes, focusBlockMin, breakMin } = event.config;
      const rests =
        focusBlockMin && breakMin
          ? Math.floor((durationMinutes - 1) / focusBlockMin) * breakMin
          : 0;
      const durationMs = (durationMinutes + rests) * 60_000;
      const nextState: ActiveSessionState = {
        id: event.id,
        status: 'active',
        config: event.config,
        startedAtMs: nowMs,
        targetEndAtMs: nowMs + durationMs,
        pausedAtMs: null,
        totalPausedMs: 0,
        elapsedSec: 0,
        remainingSec: event.config.durationMinutes * 60,
        currentEscalationStage: null,
        lastEyeBreakAtMs: nowMs,
        lastHydrationAtMs: nowMs,
        triggeredStage1: false,
        triggeredStage2: false,
        triggeredStage3: false,
        activeJob: event.initialJob ?? null,
        lastConfirmationMessage: null,
      };
      effects.push({
        type: 'LOG_ACTIVITY',
        category: 'sessions',
        title: `Started ${event.config.title}`,
        subtitle: `${event.config.durationMinutes} min · ${event.config.mode.replace('_', ' ')}`,
        severity: 'info',
      });
      return { state: nextState, effects };
    }

    case 'PAUSE_SESSION': {
      if (state.status !== 'active') return { state, effects };
      return {
        state: { ...state, status: 'paused', pausedAtMs: nowMs },
        effects,
      };
    }

    case 'RESUME_SESSION': {
      if (state.status !== 'paused' || state.pausedAtMs === null || state.targetEndAtMs === null) {
        return { state, effects };
      }
      const pausedDelta = Math.max(0, nowMs - state.pausedAtMs);
      return {
        state: {
          ...state,
          status: 'active',
          pausedAtMs: null,
          totalPausedMs: state.totalPausedMs + pausedDelta,
          lastEyeBreakAtMs:
            state.lastEyeBreakAtMs === null ? null : state.lastEyeBreakAtMs + pausedDelta,
          lastHydrationAtMs:
            state.lastHydrationAtMs === null ? null : state.lastHydrationAtMs + pausedDelta,
          targetEndAtMs: state.targetEndAtMs + pausedDelta,
        },
        effects,
      };
    }

    case 'FAST_FORWARD_SECONDS': {
      if (
        (state.status !== 'active' && state.status !== 'alerting') ||
        state.targetEndAtMs === null ||
        state.startedAtMs === null
      ) {
        return { state, effects };
      }
      const shiftMs = event.seconds * 1000;
      const shiftedState: ActiveSessionState = {
        ...state,
        startedAtMs: state.startedAtMs - shiftMs,
        targetEndAtMs: state.targetEndAtMs - shiftMs,
        lastEyeBreakAtMs: state.lastEyeBreakAtMs !== null ? state.lastEyeBreakAtMs - shiftMs : null,
        lastHydrationAtMs:
          state.lastHydrationAtMs !== null ? state.lastHydrationAtMs - shiftMs : null,
      };
      return sessionReducer(shiftedState, { type: 'TICK' }, nowMs);
    }

    case 'TICK': {
      if (
        (state.status !== 'active' && state.status !== 'alerting') ||
        !state.config ||
        state.startedAtMs === null ||
        state.targetEndAtMs === null ||
        !state.id
      ) {
        return { state, effects };
      }

      const wall = Math.max(
        0,
        Math.floor((nowMs - state.startedAtMs - state.totalPausedMs) / 1000),
      );
      const focus = (state.config.focusBlockMin ?? 0) * 60;
      const rest = (state.config.breakMin ?? 0) * 60;
      const cycle = focus + rest;
      const total = state.config.durationMinutes * 60;
      const position = cycle ? wall % cycle : 0;
      const elapsedSec = Math.min(
        total,
        focus && rest ? Math.floor(wall / cycle) * focus + Math.min(position, focus) : wall,
      );
      const remainingSec = total - elapsedSec;
      const breakSec = focus && rest && remainingSec && position >= focus ? cycle - position : 0;
      const blockSec = focus ? Math.min(remainingSec, Math.max(0, focus - position)) : remainingSec;
      const remainingMin = remainingSec / 60;

      let nextState: ActiveSessionState = {
        ...state,
        elapsedSec,
        remainingSec,
        breakSec,
        blockSec,
      };

      const isPowerNap =
        state.config.mode === 'hackathon_overnight' &&
        state.config.overnightPreset === 'power_nap';

      const check = (state.config.checkInMin ?? 0) * 60;
      const wakeCheck =
        state.config.mode === 'hackathon_overnight' &&
        !isPowerNap &&
        check &&
        remainingSec > state.config.leadStage1Min * 60 &&
        Math.floor(elapsedSec / check) > Math.floor(state.elapsedSec / check);
      if (remainingSec && (Boolean(breakSec) !== Boolean(state.breakSec) || wakeCheck)) {
        nextState.status = 'alerting';
        effects.push({
          type: 'TRIGGER_ALERT',
          patternId: 'WELLNESS_NUDGE',
          title: wakeCheck ? 'Overnight check-in' : breakSec ? 'Pomodoro break' : 'Back to focus',
          subtitle: wakeCheck
            ? 'Check your energy and rest if you feel tired.'
            : breakSec
              ? 'Step away until the next focus block.'
              : 'Your next focus block has started.',
          confirmLabel: wakeCheck ? "I'm awake" : 'Got it',
          initialStage: 1,
          sourceType: 'session',
          sourceId: state.id,
        });
      }
      if (breakSec) return { state: nextState, effects };

      // Mode 1: Deep Work periodic eye-break (20-20-20) and hydration nudges
      if (state.config.mode === 'deep_work' && !focus && remainingSec > 60) {
        const eyeIntervalMs = state.config.eyeBreakIntervalMin * 60_000;
        if (state.lastEyeBreakAtMs !== null && nowMs - state.lastEyeBreakAtMs >= eyeIntervalMs) {
          nextState = { ...nextState, lastEyeBreakAtMs: nowMs, status: 'alerting' };
          effects.push({
            type: 'TRIGGER_ALERT',
            patternId: 'WELLNESS_NUDGE',
            title: '20-20-20 Eye Break',
            subtitle: 'Look 20 ft away for 20 seconds to prevent eye strain.',
            confirmLabel: 'Break taken',
            initialStage: 1,
            sourceType: 'session',
            sourceId: state.id,
          });
        }

        const hydroIntervalMs = state.config.hydrationIntervalMin * 60_000;
        if (
          state.lastHydrationAtMs !== null &&
          nowMs - state.lastHydrationAtMs >= hydroIntervalMs
        ) {
          nextState = { ...nextState, lastHydrationAtMs: nowMs, status: 'alerting' };
          effects.push({
            type: 'TRIGGER_ALERT',
            patternId: 'WELLNESS_NUDGE',
            title: 'Hydration & Posture Check',
            subtitle: 'Drink water and relax your shoulders.',
            confirmLabel: 'Break taken',
            initialStage: 1,
            sourceType: 'session',
            sourceId: state.id,
          });
        }
      }

      // Escalating end-of-session / checkpoint / wake-up sequence
      const confirmLabel =
        state.config.mode === 'hackathon_overnight'
          ? "I'm awake"
          : state.config.mode === 'lab_exam'
            ? 'Checkpoint noted'
            : 'Break taken';

      if (
        !isPowerNap &&
        remainingSec &&
        !nextState.triggeredStage1 &&
        remainingMin <= state.config.leadStage1Min
      ) {
        nextState = {
          ...nextState,
          status: 'alerting',
          currentEscalationStage: 1,
          triggeredStage1: true,
        };
        effects.push({
          type: 'TRIGGER_ALERT',
          patternId: 'TIMER_JOB_WAKEUP',
          title: `${state.config.title} — ${Math.max(1, Math.round(remainingMin))} min left`,
          subtitle: 'Stage 1 · Gentle wristband pulse.',
          confirmLabel,
          initialStage: 1,
          sourceType: 'session',
          sourceId: state.id,
        });
      }

      if (
        !isPowerNap &&
        remainingSec &&
        !nextState.triggeredStage2 &&
        remainingMin <= state.config.leadStage2Min
      ) {
        nextState = {
          ...nextState,
          status: 'alerting',
          currentEscalationStage: 2,
          triggeredStage2: true,
        };
        effects.push({ type: 'ADVANCE_ALERT_STAGE', stage: 2 });
      }

      if (
        !isPowerNap &&
        remainingSec &&
        !nextState.triggeredStage3 &&
        remainingMin <= state.config.leadStage3Min
      ) {
        nextState = {
          ...nextState,
          status: 'alerting',
          currentEscalationStage: 3,
          triggeredStage3: true,
        };
        effects.push({ type: 'ADVANCE_ALERT_STAGE', stage: 3 });
      }

      if (remainingSec === 0 && state.remainingSec > 0) {
        if (isPowerNap) {
          nextState = {
            ...nextState,
            status: 'alerting',
            currentEscalationStage: 1,
          };
          effects.push({
            type: 'TRIGGER_ALERT',
            patternId: 'TIMER_JOB_WAKEUP',
            title: state.config.title + ' · Wake up',
            subtitle: 'Power nap complete — escalating until confirmed.',
            confirmLabel: "I'm awake",
            initialStage: 1,
            sourceType: 'session',
            sourceId: state.id + '-end',
          });
        } else {
          nextState.status = 'alerting';
          effects.push({
            type: 'TRIGGER_ALERT',
            patternId: 'TIMER_JOB_WAKEUP',
            title: state.config.title + ' · Time is up',
            subtitle: 'Your target time has elapsed.',
            confirmLabel: 'Done',
            initialStage: 3,
            sourceType: 'session',
            sourceId: state.id + '-end',
          });
        }
      }
      if (remainingSec === 0 && state.config.mode !== 'hackathon_overnight') {
        nextState = { ...nextState, status: 'completed' };
        effects.push({
          type: 'LOG_ACTIVITY',
          category: 'sessions',
          title: `Completed ${state.config.title}`,
          subtitle: `${state.config.durationMinutes} min session finished cleanly`,
          severity: 'success',
        });
      }

      return { state: nextState, effects };
    }

    case 'CLI_JOB_EVENT': {
      const p = event.payload;
      // Late job alerts still fire, but cannot reopen a finished timer.
      const alertStatus = state.id && state.status !== 'completed' ? 'alerting' : state.status;
      const existing = state.activeJob;
      const statusMap: Record<CliJobEvent['event'], TrackedJob['status']> = {
        'job.started': 'running',
        'job.heartbeat': existing?.status === 'finishing' ? 'finishing' : 'running',
        'job.progress': (p.progressPct ?? 0) >= 90 ? 'finishing' : 'running',
        'job.finishing': 'finishing',
        'job.completed': 'completed',
        'job.crashed': 'crashed',
        'job.cancelled': 'cancelled',
      };

      const updatedJob: TrackedJob = {
        id: p.jobId,
        command: p.command,
        label: p.label ?? existing?.label ?? p.command,
        hostName: p.hostName,
        status: statusMap[p.event],
        progressPct:
          p.progressPct ?? existing?.progressPct ?? (p.event === 'job.completed' ? 100 : 0),
        etaSeconds: p.etaSeconds ?? existing?.etaSeconds ?? null,
        exitCode: p.exitCode ?? existing?.exitCode ?? null,
        errorSummary: p.errorSummary ?? existing?.errorSummary ?? null,
        laptopBatteryPct: p.laptopBatteryPct ?? existing?.laptopBatteryPct ?? null,
        startedAtMs: existing?.id === p.jobId ? existing.startedAtMs : nowMs,
        lastHeartbeatAtMs: nowMs,
        endedAtMs:
          p.event === 'job.completed' || p.event === 'job.crashed' || p.event === 'job.cancelled'
            ? nowMs
            : null,
      };

      let nextState: ActiveSessionState = {
        ...state,
        activeJob: updatedJob,
      };

      if (p.event === 'job.started') {
        effects.push({
          type: 'LOG_ACTIVITY',
          category: 'jobs',
          title: `Job started: ${updatedJob.label}`,
          subtitle: `${updatedJob.hostName} · ${updatedJob.command}`,
          severity: 'info',
        });
      } else if (p.event === 'job.finishing') {
        nextState = {
          ...nextState,
          status: alertStatus,
          currentEscalationStage: 1,
        };
        effects.push({
          type: 'TRIGGER_ALERT',
          patternId: 'TIMER_JOB_WAKEUP',
          title: `Job finishing: ${updatedJob.label}`,
          subtitle: `${updatedJob.progressPct}% complete on ${updatedJob.hostName}.`,
          confirmLabel: "I'm awake",
          initialStage: 1,
          sourceType: 'job',
          sourceId: updatedJob.id,
        });
      } else if (p.event === 'job.completed') {
        nextState = {
          ...nextState,
          status: alertStatus,
          currentEscalationStage: 2,
        };
        effects.push({
          type: 'TRIGGER_ALERT',
          patternId: 'TIMER_JOB_WAKEUP',
          title: `Job completed: ${updatedJob.label}`,
          subtitle: `Exited cleanly (code 0) on ${updatedJob.hostName}.`,
          confirmLabel: "I'm awake",
          initialStage: 2,
          sourceType: 'job',
          sourceId: updatedJob.id,
        });
        effects.push({
          type: 'LOG_ACTIVITY',
          category: 'jobs',
          title: `Job completed: ${updatedJob.label}`,
          subtitle: `${updatedJob.hostName} · exit 0`,
          severity: 'success',
        });
      } else if (p.event === 'job.crashed') {
        nextState = {
          ...nextState,
          status: alertStatus,
          currentEscalationStage: 3,
        };
        effects.push({
          type: 'TRIGGER_ALERT',
          patternId: 'JOB_CRASH_ERROR',
          title: `Job crashed: ${updatedJob.label}`,
          subtitle:
            updatedJob.errorSummary ??
            `Exit code ${updatedJob.exitCode ?? 1} on ${updatedJob.hostName}`,
          confirmLabel: 'Checking error',
          initialStage: 3,
          sourceType: 'job',
          sourceId: updatedJob.id,
        });
        effects.push({
          type: 'LOG_ACTIVITY',
          category: 'jobs',
          title: `Job crashed: ${updatedJob.label}`,
          subtitle: updatedJob.errorSummary ?? `Exit code ${updatedJob.exitCode ?? 1}`,
          severity: 'critical',
        });
      }

      return { state: nextState, effects };
    }

    case 'CONFIRM_SESSION_ALERT': {
      if (state.status !== 'alerting') return { state, effects };
      const isFinalWakeup = state.remainingSec === 0;
      const nextStatus: SessionLifecycleStatus = isFinalWakeup ? 'completed' : 'active';
      const viaText =
        event.via === 'wristband_tap' ? 'Wristband tap acknowledged.' : 'Confirmed on phone.';
      return {
        state: {
          ...state,
          status: nextStatus,
          lastConfirmationMessage: `${event.confirmationLabel} — ${viaText}`,
        },
        effects,
      };
    }

    case 'END_SESSION': {
      if (state.status === 'idle' || state.status === 'completed' || state.status === 'ended_early') {
        return { state, effects };
      }
      const title = state.config?.title ?? 'Coding Session';
      effects.push({
        type: 'LOG_ACTIVITY',
        category: 'sessions',
        title: `Ended ${title}`,
        subtitle: `Ran for ${Math.max(1, Math.round(state.elapsedSec / 60))} min`,
        severity: 'info',
      });
      return {
        state: {
          ...createInitialSessionState(),
          status: 'ended_early',
        },
        effects,
      };
    }
  }
}

export interface ScheduledAlertInfo {
  kind: 'wake' | 'checkin' | 'lead' | 'break' | 'focus' | 'complete' | 'none';
  atMs: number | null;
  remainingSec: number | null;
  stage?: EscalationStage;
  crossesMidnight: boolean;
}

function crossesLocalMidnight(nowMs: number, atMs: number): boolean {
  if (atMs <= nowMs) return false;
  const nowDate = new Date(nowMs);
  const targetDate = new Date(atMs);
  return (
    targetDate.getFullYear() !== nowDate.getFullYear() ||
    targetDate.getMonth() !== nowDate.getMonth() ||
    targetDate.getDate() !== nowDate.getDate()
  );
}

export function getNextScheduledAlert(
  state: ActiveSessionState,
  nowMs: number,
): ScheduledAlertInfo {
  const config = state.config;
  if (
    !config ||
    state.startedAtMs === null ||
    state.targetEndAtMs === null ||
    state.status === 'idle' ||
    state.status === 'completed' ||
    state.status === 'ended_early' ||
    state.remainingSec <= 0
  ) {
    return {
      kind: 'none',
      atMs: null,
      remainingSec: null,
      crossesMidnight: false,
    };
  }

  const pendingPauseMs =
    state.status === 'paused' && state.pausedAtMs !== null
      ? Math.max(0, nowMs - state.pausedAtMs)
      : 0;
  const effectiveTotalPausedMs = state.totalPausedMs + pendingPauseMs;
  const effectiveTargetEndAtMs = state.targetEndAtMs + pendingPauseMs;

  if (effectiveTargetEndAtMs < nowMs) {
    return {
      kind: 'none',
      atMs: null,
      remainingSec: null,
      crossesMidnight: false,
    };
  }

  const makeInfo = (
    kind: ScheduledAlertInfo['kind'],
    atMs: number,
    stage?: EscalationStage,
  ): ScheduledAlertInfo => ({
    kind,
    atMs,
    remainingSec: Math.max(0, Math.ceil((atMs - nowMs) / 1000)),
    ...(stage !== undefined ? { stage } : {}),
    crossesMidnight: crossesLocalMidnight(nowMs, atMs),
  });

  const isPowerNap =
    config.mode === 'hackathon_overnight' && config.overnightPreset === 'power_nap';

  if (isPowerNap) {
    return makeInfo('wake', effectiveTargetEndAtMs, 1);
  }

  const startedAtMs = state.startedAtMs;
  const wallSecToAtMs = (wallSec: number): number =>
    startedAtMs + effectiveTotalPausedMs + wallSec * 1000;

  const activeWallSec = Math.max(
    0,
    Math.floor((nowMs - startedAtMs - effectiveTotalPausedMs) / 1000),
  );
  const totalFocusSec = config.durationMinutes * 60;
  const focusSec = (config.focusBlockMin ?? 0) * 60;
  const restSec = (config.breakMin ?? 0) * 60;
  const hasPomodoro = focusSec > 0 && restSec > 0;
  const cycleSec = focusSec + restSec;

  const focusElapsedToWallSec = (targetFocusSec: number): number => {
    if (!hasPomodoro || targetFocusSec <= 0) return Math.max(0, targetFocusSec);
    const priorRests = Math.floor((targetFocusSec - 1) / focusSec) * restSec;
    return targetFocusSec + priorRests;
  };

  if (hasPomodoro) {
    const positionInCycle = activeWallSec % cycleSec;
    const currentFocusElapsedSec = Math.min(
      totalFocusSec,
      Math.floor(activeWallSec / cycleSec) * focusSec + Math.min(positionInCycle, focusSec),
    );
    const currentRemainingFocusSec = Math.max(0, totalFocusSec - currentFocusElapsedSec);
    if (currentRemainingFocusSec > 0 && positionInCycle >= focusSec) {
      const nextFocusStartWallSec = (Math.floor(activeWallSec / cycleSec) + 1) * cycleSec;
      return makeInfo('focus', wallSecToAtMs(nextFocusStartWallSec));
    }
  }

  type Candidate = {
    kind: ScheduledAlertInfo['kind'];
    atMs: number;
    stage?: EscalationStage;
    tieOrder: number;
  };
  const candidates: Candidate[] = [];

  if (hasPomodoro) {
    const completedBlocks = Math.floor(activeWallSec / cycleSec);
    const blockEndFocusSec = (completedBlocks + 1) * focusSec;
    if (blockEndFocusSec < totalFocusSec) {
      const breakWallSec = completedBlocks * cycleSec + focusSec;
      const breakAtMs = wallSecToAtMs(breakWallSec);
      if (breakAtMs > nowMs) {
        candidates.push({ kind: 'break', atMs: breakAtMs, tieOrder: 0 });
      }
    }
  }

  if (config.mode === 'hackathon_overnight') {
    const checkSec = (config.checkInMin ?? 0) * 60;
    if (checkSec > 0) {
      const nextCheckIndex = Math.floor(Math.max(activeWallSec, state.elapsedSec) / checkSec) + 1;
      const nextCheckElapsedSec = nextCheckIndex * checkSec;
      const stage1StartElapsedSec = totalFocusSec - Math.round(config.leadStage1Min * 60);
      if (nextCheckElapsedSec < stage1StartElapsedSec) {
        const checkAtMs = wallSecToAtMs(nextCheckElapsedSec);
        if (checkAtMs > nowMs) {
          candidates.push({ kind: 'checkin', atMs: checkAtMs, tieOrder: 1 });
        }
      }
    }
  }

  const leadStages: Array<{
    stage: EscalationStage;
    triggered: boolean;
    leadMin: number;
  }> = [
    { stage: 1, triggered: state.triggeredStage1, leadMin: config.leadStage1Min },
    { stage: 2, triggered: state.triggeredStage2, leadMin: config.leadStage2Min },
    { stage: 3, triggered: state.triggeredStage3, leadMin: config.leadStage3Min },
  ];

  for (const item of leadStages) {
    if (item.triggered) continue;
    const targetFocusSec = totalFocusSec - Math.round(item.leadMin * 60);
    if (targetFocusSec <= 0 || targetFocusSec >= totalFocusSec) continue;
    const leadAtMs = wallSecToAtMs(focusElapsedToWallSec(targetFocusSec));
    if (leadAtMs > nowMs) {
      candidates.push({
        kind: 'lead',
        atMs: leadAtMs,
        stage: item.stage,
        tieOrder: 2 + item.stage,
      });
    }
  }

  candidates.push({
    kind: 'complete',
    atMs: effectiveTargetEndAtMs,
    tieOrder: 10,
  });

  candidates.sort((a, b) => (a.atMs !== b.atMs ? a.atMs - b.atMs : a.tieOrder - b.tieOrder));
  const next = candidates[0]!;
  return makeInfo(next.kind, next.atMs, next.stage);
}
