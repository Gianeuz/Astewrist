import {
  HAPTIC_PATTERNS,
  t,
  createInitialAlertEngineState,
  getScaledIntensity,
  getTopActiveAlert,
  getWaveformDurationMs,
  resolveEffectiveAlertOutput,
  sessionReducer,
  type AlertOutputMode,
} from '@astewrist/core';
import { playAlertOutput, stopLocalAlertOutput } from '../services/haptics';
import {
  type Runtime,
  INITIAL_BAND,
  LocalAlertPlaybackState,
  AstewristStoreState,
  getRuntimeAlertCapabilities,
  INITIAL_SAFETY_NET,
} from './runtime';
export function alertEngineSlice({
  get,
  set,
  lifecycle,
  clearPreviewTimer,
  onVibrationStatus,
  dispatchAlertEngine,
}: Runtime): Pick<
  AstewristStoreState,
  | 'activeHaptic'
  | 'localPlayback'
  | 'vibrationStatus'
  | 'lastToastMessage'
  | 'alertEngine'
  | 'safetyNet'
  | 'safetyCooldowns'
  | 'activityLogs'
  | 'stopActiveFeedback'
  | 'previewPattern'
  | 'confirmTopAlert'
  | 'confirmAlertById'
> {
  return {
    activeHaptic: null,
    localPlayback: null,
    vibrationStatus: null,
    lastToastMessage: null,

    alertEngine: createInitialAlertEngineState({
      bandConnection: INITIAL_BAND.connectionState,
      alertOutputMode: 'wristband',
      userStrengthPct: 75,
      phoneFallbackEnabled: true,
    }),
    safetyNet: INITIAL_SAFETY_NET,
    safetyCooldowns: {},
    activityLogs: [],

    stopActiveFeedback: () => {
      clearPreviewTimer();
      void (get().physical ?? get().transport).stopHaptic().catch(() => undefined);
      stopLocalAlertOutput();
      set({ localPlayback: null });
    },

    previewPattern: async (patternId, stage = 2, toastText, overrideOutputMode) => {
      const s = get();
      const targetMode = overrideOutputMode ?? s.alertOutputMode;
      const intensity = getScaledIntensity(patternId, stage, s.vibrationStrengthPct);
      const spec = HAPTIC_PATTERNS[patternId];
      const previewDurationMs = Math.max(
        1600,
        getWaveformDurationMs(spec.waveformsMs[stage]) + 400,
      );
      const caps = getRuntimeAlertCapabilities();
      const activeSessionMode =
        s.session.id &&
        (s.session.status === 'active' ||
          s.session.status === 'paused' ||
          s.session.status === 'alerting')
          ? (s.session.config?.mode ?? null)
          : null;
      const resolved = resolveEffectiveAlertOutput({
        selectedOutput: targetMode,
        sessionMode: activeSessionMode,
        silentOnly: activeSessionMode ? s.session.config?.silentOnly : undefined,
        bandConnection: s.band.connectionState,
        phoneFallbackEnabled: overrideOutputMode === 'wristband' ? true : s.phoneFallbackEnabled,
        platform: caps.platform,
        webVibrationSupported: caps.webVibrationSupported,
        webTabHidden: caps.webTabHidden,
        vibrationStatus: null,
      });

      clearPreviewTimer();

      if (resolved.effectiveChannel === 'visual_only') {
        void (s.physical ?? s.transport).stopHaptic().catch(() => undefined);
        stopLocalAlertOutput();
        set({ localPlayback: null });
        const message = resolved.vibrationUnavailable
          ? t(s.locale, 'alertOut.vibrationUnavailable')
          : t(s.locale, 'home.noBand');
        set({ lastToastMessage: message });
        return message;
      }

      // Start vibration in the tap handler. Audio playback unlocks its own context.
      if (resolved.effectiveChannel === 'wristband') {
        await playAlertOutput({
          outputMode: 'wristband',
          patternId,
          stage,
          intensityPct: intensity,
          previewOnly: true,
        });
        await (s.physical ?? s.transport).sendHapticCommand(patternId, intensity, stage, false);
        lifecycle.previewCleanupTimer = setTimeout(() => {
          if (!getTopActiveAlert(get().alertEngine)) {
            void (get().physical ?? get().transport).stopHaptic().catch(() => undefined);
          }
        }, previewDurationMs);
      } else {
        const effectiveLocalMode: AlertOutputMode = resolved.effectiveChannel;
        await playAlertOutput({
          onVibrationStatus,
          outputMode: effectiveLocalMode,
          patternId,
          stage,
          intensityPct: intensity,
          toneStyle: s.toneStyle,
          earbudsVolumePct: s.earbudsVolumePct,
          previewOnly: true,
        });
        const playback: LocalAlertPlaybackState = {
          outputMode: effectiveLocalMode,
          patternId,
          stage,
          intensityPct: intensity,
          toneStyle: s.toneStyle,
          earbudsVolumePct: s.earbudsVolumePct,
          repeat: false,
          timestampMs: Date.now(),
        };
        set({ localPlayback: playback });
        lifecycle.previewCleanupTimer = setTimeout(() => {
          if (
            !getTopActiveAlert(get().alertEngine) &&
            get().localPlayback?.timestampMs === playback.timestampMs
          ) {
            stopLocalAlertOutput();
            set({ localPlayback: null });
          }
        }, previewDurationMs);
      }

      const modeTag =
        resolved.effectiveChannel === 'earbuds_tone'
          ? resolved.usesFallback
            ? 'Earbuds Chime fallback'
            : 'Earbuds Chime'
          : resolved.effectiveChannel === 'phone_vibrate'
            ? resolved.isSilentExam
              ? 'Exam vibration'
              : 'Phone vibration'
            : resolved.effectiveChannel === 'phone_and_earbuds'
              ? resolved.usesFallback
                ? 'Phone + Earbuds fallback'
                : 'Phone + Earbuds'
              : 'Band';

      const status = get().vibrationStatus;
      let message: string;
      if (resolved.willVibratePhone && status && status !== 'requested') {
        message = t(s.locale, `vibration.${status}`);
      } else if (
        caps.platform === 'web' &&
        resolved.effectiveChannel === 'phone_vibrate' &&
        status === 'requested'
      ) {
        message = t(s.locale, 'alertOut.vibrationRequested');
      } else {
        message = toastText ?? `Preview (${modeTag}): ${spec.glyph} (${intensity}% strength)`;
      }
      set({ lastToastMessage: message });
      return message;
    },

    confirmTopAlert: (source) => {
      const nowMs = Date.now();
      const top = getTopActiveAlert(get().alertEngine);
      if (!top) {
        set({
          lastToastMessage:
            source === 'wristband_tap'
              ? 'Wristband tap detected — all clear, no active alerts.'
              : null,
        });
        return;
      }

      dispatchAlertEngine({ type: 'ACKNOWLEDGE_TOP', ackSource: source }, nowMs);

      if (top.sourceType === 'session' || top.sourceType === 'job') {
        const res = sessionReducer(
          get().session,
          { type: 'CONFIRM_SESSION_ALERT', confirmationLabel: top.confirmLabel, via: source },
          nowMs,
        );
        set({ session: res.state });
      }

      set({
        lastToastMessage:
          source === 'wristband_tap'
            ? `Confirmed (${top.confirmLabel}) — Wristband tap acknowledged.`
            : `Confirmed (${top.confirmLabel}).`,
      });
    },

    confirmAlertById: (alertId, source) => {
      const nowMs = Date.now();
      const target = get().alertEngine.alerts.find((a) => a.id === alertId);
      dispatchAlertEngine({ type: 'ACKNOWLEDGE_BY_ID', alertId, ackSource: source }, nowMs);
      if (target && (target.sourceType === 'session' || target.sourceType === 'job')) {
        const res = sessionReducer(
          get().session,
          { type: 'CONFIRM_SESSION_ALERT', confirmationLabel: target.confirmLabel, via: source },
          nowMs,
        );
        set({ session: res.state });
      }
      if (target) {
        set({
          lastToastMessage:
            source === 'wristband_tap'
              ? `Confirmed (${target.confirmLabel}) — Wristband tap acknowledged.`
              : `Confirmed (${target.confirmLabel}).`,
        });
      }
    },
  };
}
