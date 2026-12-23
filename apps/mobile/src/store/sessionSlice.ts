import { createInitialSessionState, getTopActiveAlert, sessionReducer } from '@astewrist/core';
import { unlockLocalAlertAudio } from '../services/haptics';
import { recordSessionStartInCloud } from '../services/supabase';
import { type Runtime, AstewristStoreState, makeId, INITIAL_SESSION } from './runtime';
export function sessionSlice({
  get,
  set,
  lifecycle,
  dispatchAlertEngine,
  runSafetyNetCheck,
  applySessionEffects,
}: Runtime): Pick<
  AstewristStoreState,
  | 'session'
  | 'tick'
  | 'startSession'
  | 'endAndStartSession'
  | 'sessionPreset'
  | 'prepareSession'
  | 'consumeSessionDraft'
  | 'pauseOrResumeSession'
  | 'endSession'
> {
  return {
    session: INITIAL_SESSION,
    tick: () => {
      const nowMs = Date.now();
      const s = get();

      // 1. Advance active session timer & mode checks
      if (s.session.status === 'active' || s.session.status === 'alerting') {
        const sessRes = sessionReducer(s.session, { type: 'TICK' }, nowMs);
        set({ session: sessRes.state });
        applySessionEffects(sessRes.effects, nowMs);
      }

      // 2. Advance alert escalation ticks
      if (getTopActiveAlert(get().alertEngine)) {
        dispatchAlertEngine({ type: 'TICK' }, nowMs);
      }

      // 3. Evaluate Safety Net heartbeats & batteries
      runSafetyNetCheck(nowMs);
    },

    startSession: (config) => {
      const nowMs = Date.now();
      const s0 = get();
      const isCurrentlyActive =
        Boolean(s0.session.id) &&
        (s0.session.status === 'active' ||
          s0.session.status === 'paused' ||
          s0.session.status === 'alerting');

      if (
        !lifecycle.bypassDuplicateStartGuard &&
        isCurrentlyActive &&
        s0.session.id &&
        s0.session.config &&
        lifecycle.lastSessionStartAtMs !== null &&
        nowMs - lifecycle.lastSessionStartAtMs < 600 &&
        s0.session.config.mode === config.mode &&
        s0.session.config.title === config.title &&
        s0.session.config.durationMinutes === config.durationMinutes
      ) {
        return s0.session.id;
      }

      lifecycle.lastSessionStartAtMs = nowMs;

      if (
        config.mode !== 'lab_exam' &&
        (s0.alertOutputMode === 'earbuds_tone' ||
          s0.alertOutputMode === 'phone_and_earbuds' ||
          s0.phoneFallbackEnabled)
      ) {
        void unlockLocalAlertAudio();
      }
      const id = makeId('session');
      // Build activity comes from paired CLI events, never sample telemetry.
      const initialJob = config.mode === 'build_ml_watch' ? s0.session.activeJob : null;

      const res = sessionReducer(
        createInitialSessionState(),
        { type: 'START_SESSION', id, config, initialJob },
        nowMs,
      );

      set({ session: res.state, lastToastMessage: `${config.title} started.` });
      applySessionEffects(res.effects, nowMs);
      const uid = get().cloudUserId;
      if (uid) {
        void recordSessionStartInCloud(uid, config, nowMs);
      }
      return id;
    },

    endAndStartSession: (config) => {
      const s0 = get();
      const isRunning =
        Boolean(s0.session.id) &&
        (s0.session.status === 'active' ||
          s0.session.status === 'paused' ||
          s0.session.status === 'alerting');
      if (isRunning) {
        get().endSession();
      }
      lifecycle.bypassDuplicateStartGuard = true;
      try {
        return get().startSession(config);
      } finally {
        lifecycle.bypassDuplicateStartGuard = false;
      }
    },

    sessionPreset: { mode: 'deep_work', revision: 0 },
    prepareSession: (mode, draft) =>
      set((state) => ({
        sessionPreset: { mode, draft, revision: state.sessionPreset.revision + 1 },
      })),

    consumeSessionDraft: (revision) => {
      const preset = get().sessionPreset;
      if (preset.revision === revision && preset.draft) {
        set({ sessionPreset: { mode: preset.mode, revision } });
      }
    },

    pauseOrResumeSession: () => {
      const nowMs = Date.now();
      const s = get().session;
      const evt =
        s.status === 'paused'
          ? ({ type: 'RESUME_SESSION' } as const)
          : ({ type: 'PAUSE_SESSION' } as const);
      const res = sessionReducer(s, evt, nowMs);
      set({ session: res.state });
    },

    endSession: () => {
      const { status } = get().session;
      if (status !== 'active' && status !== 'paused' && status !== 'alerting') return;
      const nowMs = Date.now();
      lifecycle.lastSessionStartAtMs = null;
      const res = sessionReducer(get().session, { type: 'END_SESSION' }, nowMs);
      set({ session: res.state, lastToastMessage: 'Session ended.' });
      applySessionEffects(res.effects, nowMs);
      dispatchAlertEngine({ type: 'DISMISS_ALL' }, nowMs);
    },
  };
}
