import { Platform } from 'react-native';
import { type BrowserBand } from '../services/browserBand';
import type { VibrationStatus } from '../services/webVibration';
import {
  HAPTIC_PATTERNS,
  alertEngineReducer,
  createInitialSessionState,
  evaluateSafetyNet,
  getWaveformDurationMs,
  resolveEffectiveAlertOutput,
  sessionReducer,
  type ActiveSessionState,
  type ActivityLogCategory,
  type ActivityLogEntry,
  type AlertEngineState,
  type AlertOutputMode,
  type AlertToneStyle,
  type BandDevice,
  type EscalationStage,
  type HapticPatternId,
  type Locale,
  type SafetyNetCooldownMap,
  type SafetyNetSummary,
  type SessionConfig,
  type SessionMode,
  type ThemeMode,
} from '@astewrist/core';
import {
  SimulatedBleTransport,
  type HapticPlaybackEvent,
  type HardwareTransport,
} from '@astewrist/ble';
import { playAlertOutput, stopLocalAlertOutput } from '../services/haptics';
import { insertLogInCloud, type PairedCliHost } from '../services/supabase';
export const nowSeed = Date.now();

export const createTransport = () =>
  new SimulatedBleTransport({
    scanDelayMs: 650,
    initialConnected: false,
  });

export const onboardingKey = (id: string) => 'pabantay:onboarding:' + id;
export const navigationTourKey = (id: string | null) => 'pabantay:navigation-tour:' + (id ?? 'guest');

export const INITIAL_BAND: BandDevice = {
  id: 'pabantay-band-sim-01',
  name: 'Astewrist Band',
  connectionState: 'disconnected',
  batteryPct: null,
  rssiDbm: 0,
  lastSyncedAtMs: 0,
  disconnectedSinceMs: null,
  firmwareVersion: '1.0.0-sim',
};

export interface PermissionsState {
  bluetooth: boolean;
  notifications: boolean;
}

export interface LocalAlertPlaybackState {
  outputMode: AlertOutputMode;
  patternId: HapticPatternId;
  stage: EscalationStage;
  intensityPct: number;
  toneStyle: AlertToneStyle;
  earbudsVolumePct: number;
  repeat: boolean;
  timestampMs: number;
}

export type SessionDraft = Pick<SessionConfig, 'title' | 'durationMinutes'>;

export interface AstewristStoreState {
  // Preferences & Onboarding
  hasCompletedOnboarding: boolean;
  navigationTourPending: boolean;
  welcomePreviewMinutes: number | null;
  themeMode: ThemeMode;
  locale: Locale;
  profileName: string;
  studentCourse: string;
  alertOutputMode: AlertOutputMode;
  toneStyle: AlertToneStyle;
  earbudsVolumePct: number;
  vibrationStrengthPct: number;
  phoneFallbackEnabled: boolean;
  protectionEnabled: boolean;
  demoModeEnabled: boolean;
  demoDrawerOpen: boolean;
  cliPairingCode: string;
  permissions: PermissionsState;

  // Devices & BLE Transport
  transport: HardwareTransport;
  physical: BrowserBand | null;
  pairBrowserBand: () => Promise<void>;
  band: BandDevice;
  bandFoundNearby: boolean;
  activeHaptic: HapticPlaybackEvent | null;
  localPlayback: LocalAlertPlaybackState | null;
  vibrationStatus: VibrationStatus | null;
  lastToastMessage: string | null;

  // Core State Machines
  session: ActiveSessionState;
  alertEngine: AlertEngineState;
  safetyNet: SafetyNetSummary;
  safetyCooldowns: SafetyNetCooldownMap;
  activityLogs: ActivityLogEntry[];

  // Cloud & Supabase Realtime State
  guestMode: boolean;
  continueAsGuest: () => void;
  authReady: boolean;
  cloudConfigured: boolean;
  loadingSnapshot: boolean;
  loadingPairingCode: boolean;
  cloudStatus: 'offline_demo' | 'connecting' | 'connected';
  cloudUserId: string | null;
  cloudEmail: string | null;
  cloudError: string | null;
  realtimeStatus: string;
  cliCodeExpiresAt: string | null;
  cliCodeIsLive: boolean;
  pairedCliHosts: PairedCliHost[];

  // Lifecycle & Preferences Actions
  initializeTransportListeners: () => () => void;
  initCloudAuth: () => () => void;
  signInCloud: (email: string, password: string) => Promise<'confirm' | void>;
  signUpCloud: (email: string, password: string, displayName?: string) => Promise<void>;
  signOutCloud: () => Promise<void>;
  refreshCloudSnapshot: () => Promise<void>;
  revokeCliHost: (tokenId: string) => Promise<void>;
  testCloudJobRoundtrip: () => Promise<void>;
  tick: () => void;
  completeOnboarding: (options?: { skipTour: boolean }) => void;
  finishNavigationTour: (result: 'skipped' | 'completed') => void;
  resetOnboarding: () => void;
  setWelcomePreviewMinutes: (minutes: number) => void;
  grantPermission: (key: keyof PermissionsState) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setLocale: (locale: Locale) => void;
  setAlertOutputMode: (mode: AlertOutputMode) => void;
  setToneStyle: (style: AlertToneStyle) => void;
  setEarbudsVolume: (pct: number) => void;
  setVibrationStrength: (pct: number) => void;
  setPhoneFallbackEnabled: (enabled: boolean) => void;
  stopActiveFeedback: () => void;
  toggleProtection: () => void;
  restoreProtection: () => Promise<void>;
  setDemoModeEnabled: (enabled: boolean) => void;
  setDemoDrawerOpen: (open: boolean) => void;
  regenerateCliPairingCode: (trigger?: 'open' | 'refresh') => Promise<void>;
  clearToast: () => void;

  // Band Actions
  scanForBand: () => Promise<void>;
  connectBand: () => Promise<void>;
  disconnectBand: () => Promise<void>;
  previewPattern: (
    patternId: HapticPatternId,
    stage?: EscalationStage,
    toastText?: string,
    overrideOutputMode?: AlertOutputMode,
  ) => Promise<string>;
  findMyWristband: () => Promise<void>;
  // Session & Alert Actions
  startSession: (config: SessionConfig) => string;
  endAndStartSession: (config: SessionConfig) => string;
  sessionPreset: { mode: SessionMode; revision: number; draft?: SessionDraft };
  prepareSession: (mode: SessionMode, draft?: SessionDraft) => void;
  consumeSessionDraft: (revision: number) => void;
  pauseOrResumeSession: () => void;
  endSession: () => void;
  confirmTopAlert: (source: 'wristband_tap' | 'phone_ui') => void;
  confirmAlertById: (alertId: string, source: 'wristband_tap' | 'phone_ui') => void;

  // Demo / Pitch Simulation Actions
  simulateWristbandTap: () => void;
  demoAdvanceEscalation: () => void;
  demoTriggerWellnessNudge: () => void;
  demoTriggerJobScenario: (
    scenario: 'started' | 'finishing' | 'completed' | 'oom' | 'heartbeat_lost',
  ) => void;
  demoToggleBandDrop: () => void;
  demoDrainBandBattery: () => void;
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function generate6DigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function getRuntimeAlertCapabilities() {
  const platform: 'web' | 'ios' | 'android' =
    Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';
  const webVibrationSupported =
    platform === 'web'
      ? typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
      : true;
  const webTabHidden =
    platform === 'web' && typeof document !== 'undefined' ? Boolean(document.hidden) : false;
  return { platform, webVibrationSupported, webTabHidden };
}

export const INITIAL_SESSION = createInitialSessionState();

export const INITIAL_SAFETY_NET = evaluateSafetyNet({
  protectionEnabled: true,
  band: INITIAL_BAND,
  activeJob: INITIAL_SESSION.activeJob,
  nowMs: nowSeed,
  cooldowns: {},
}).summary;

import type { StoreApi } from 'zustand';
export function createRuntime(api: StoreApi<AstewristStoreState>) {
  const { getState: get, setState: set } = api;
  const lifecycle = {
    themeChosenLocally: false,
    unsubscribeRealtime: null as (() => void) | null,
    previewCleanupTimer: null as ReturnType<typeof setTimeout> | null,
    lastSessionStartAtMs: null as number | null,
    bypassDuplicateStartGuard: false,
  };
  const clearPreviewTimer = () => {
    if (lifecycle.previewCleanupTimer) {
      clearTimeout(lifecycle.previewCleanupTimer);
      lifecycle.previewCleanupTimer = null;
    }
  };

  const pushLog = (
    category: ActivityLogCategory,
    title: string,
    subtitle: string,
    severity: ActivityLogEntry['severity'] = 'info',
    skipCloud = false,
  ) => {
    const entry: ActivityLogEntry = {
      id: makeId('log'),
      category,
      title,
      subtitle,
      severity,
      createdAtMs: Date.now(),
    };
    set((s) => ({ activityLogs: [entry, ...s.activityLogs].slice(0, 80) }));
    const uid = get().cloudUserId;
    if (uid && !skipCloud) {
      void insertLogInCloud(uid, {
        category: entry.category,
        title: entry.title,
        subtitle: entry.subtitle,
        severity: entry.severity,
        createdAtMs: entry.createdAtMs,
      });
    }
  };

  const onVibrationStatus = (vibrationStatus: VibrationStatus) => set({ vibrationStatus });

  const applyAlertEffects = (effects: ReturnType<typeof alertEngineReducer>['effects']) => {
    const s = get();
    const transport = s.physical ?? s.transport;
    const caps = getRuntimeAlertCapabilities();
    const sessionMode = s.session.config?.mode ?? null;
    const silentOnly = s.session.config?.silentOnly;
    const liveVibrationStatus =
      s.vibrationStatus === 'hidden' && !caps.webTabHidden ? null : s.vibrationStatus;

    for (const eff of effects) {
      if (eff.type === 'PLAY_HAPTIC') {
        clearPreviewTimer();
        const resolved = resolveEffectiveAlertOutput({
          selectedOutput: s.alertOutputMode,
          sessionMode,
          silentOnly,
          bandConnection: s.band.connectionState,
          phoneFallbackEnabled: s.phoneFallbackEnabled,
          platform: caps.platform,
          webVibrationSupported: caps.webVibrationSupported,
          webTabHidden: caps.webTabHidden,
          vibrationStatus: liveVibrationStatus,
        });

        if (resolved.effectiveChannel === 'visual_only') {
          void transport.stopHaptic().catch(() => undefined);
          stopLocalAlertOutput();
          set({ localPlayback: null });
        } else if (resolved.effectiveChannel === 'wristband') {
          stopLocalAlertOutput();
          set({ localPlayback: null });
          void transport
            .sendHapticCommand(eff.patternId, eff.intensityPct, eff.stage, eff.repeat)
            .catch(() => undefined);
          void playAlertOutput({
            outputMode: 'wristband',
            patternId: eff.patternId,
            stage: eff.stage,
            intensityPct: eff.intensityPct,
            previewOnly: true,
          });
        } else {
          const outputMode: AlertOutputMode = resolved.effectiveChannel;
          void transport.stopHaptic().catch(() => undefined);
          void playAlertOutput({
            onVibrationStatus,
            outputMode,
            patternId: eff.patternId,
            stage: eff.stage,
            intensityPct: eff.intensityPct,
            repeat: eff.repeat,
            toneStyle: s.toneStyle,
            earbudsVolumePct: s.earbudsVolumePct,
          });
          const playback: LocalAlertPlaybackState = {
            outputMode,
            patternId: eff.patternId,
            stage: eff.stage,
            intensityPct: eff.intensityPct,
            toneStyle: s.toneStyle,
            earbudsVolumePct: s.earbudsVolumePct,
            repeat: eff.repeat,
            timestampMs: Date.now(),
          };
          set({ localPlayback: playback });
          if (!eff.repeat) {
            const durMs = Math.max(
              1500,
              getWaveformDurationMs(HAPTIC_PATTERNS[eff.patternId].waveformsMs[eff.stage]) + 500,
            );
            lifecycle.previewCleanupTimer = setTimeout(() => {
              if (get().localPlayback?.timestampMs === playback.timestampMs) {
                set({ localPlayback: null });
              }
            }, durMs);
          }
        }
      } else if (eff.type === 'STOP_HAPTIC') {
        clearPreviewTimer();
        void transport.stopHaptic().catch(() => undefined);
        stopLocalAlertOutput();
        set({ localPlayback: null });
      } else if (eff.type === 'NOTIFY_PHONE_FALLBACK') {
        clearPreviewTimer();
        void transport.stopHaptic().catch(() => undefined);
        const fallbackResolved = resolveEffectiveAlertOutput({
          selectedOutput: 'wristband',
          sessionMode,
          silentOnly,
          bandConnection: 'disconnected',
          phoneFallbackEnabled: true,
          platform: caps.platform,
          webVibrationSupported: caps.webVibrationSupported,
          webTabHidden: caps.webTabHidden,
          vibrationStatus: liveVibrationStatus,
        });

        if (fallbackResolved.effectiveChannel === 'visual_only') {
          stopLocalAlertOutput();
          set({
            localPlayback: null,
            lastToastMessage: eff.title,
          });
        } else {
          const fallbackMode: AlertOutputMode =
            fallbackResolved.effectiveChannel === 'wristband'
              ? 'phone_vibrate'
              : fallbackResolved.effectiveChannel;
          void playAlertOutput({
            onVibrationStatus,
            outputMode: fallbackMode,
            patternId: eff.patternId,
            stage: eff.stage,
            intensityPct: eff.intensityPct,
            repeat: eff.repeat,
            toneStyle: s.toneStyle,
            earbudsVolumePct: s.earbudsVolumePct,
          });
          const playback: LocalAlertPlaybackState = {
            outputMode: fallbackMode,
            patternId: eff.patternId,
            stage: eff.stage,
            intensityPct: eff.intensityPct,
            toneStyle: s.toneStyle,
            earbudsVolumePct: s.earbudsVolumePct,
            repeat: eff.repeat,
            timestampMs: Date.now(),
          };
          set({
            localPlayback: playback,
            lastToastMessage: fallbackResolved.isSilentExam
              ? eff.title
              : fallbackMode === 'earbuds_tone'
                ? `Earbuds Chime fallback: ${eff.title}`
                : `Phone + Earbuds fallback: ${eff.title}`,
          });
        }
      } else if (eff.type === 'LOG_EVENT') {
        pushLog('alerts', eff.title, eff.subtitle, eff.severity);
      }
    }
  };

  const dispatchAlertEngine = (
    event: Parameters<typeof alertEngineReducer>[1],
    nowMs = Date.now(),
  ) => {
    const current = get().alertEngine;
    const res = alertEngineReducer(current, event, nowMs);
    if (res.state !== current) set({ alertEngine: res.state });
    if (res.effects.length) applyAlertEffects(res.effects);
  };

  const runSafetyNetCheck = (nowMs = Date.now()) => {
    const s = get();
    const res = evaluateSafetyNet({
      protectionEnabled: s.protectionEnabled,
      alertOutputMode: s.alertOutputMode,
      band: s.band,
      activeJob: s.session.activeJob,
      nowMs,
      cooldowns: s.safetyCooldowns,
    });

    const sameSafetyNet =
      res.summary.status === s.safetyNet.status &&
      res.summary.issues.length === s.safetyNet.issues.length &&
      res.summary.issues.every((it, i) => it.id === s.safetyNet.issues[i]?.id);

    const prevCooldownKeys = Object.keys(s.safetyCooldowns);
    const nextCooldownKeys = Object.keys(res.nextCooldowns);
    const sameCooldowns =
      prevCooldownKeys.length === nextCooldownKeys.length &&
      nextCooldownKeys.every((key) => s.safetyCooldowns[key] === res.nextCooldowns[key]);

    let nextSession = s.session;
    if (res.jobTimedOut && s.session.activeJob && s.session.activeJob.status !== 'heartbeat_lost') {
      nextSession = {
        ...s.session,
        status: s.session.id && s.session.status !== 'completed' ? 'alerting' : s.session.status,
        activeJob: { ...s.session.activeJob, status: 'heartbeat_lost' },
      };
    }

    const sessionChanged = nextSession !== s.session;
    if (
      !sameSafetyNet ||
      !sameCooldowns ||
      sessionChanged ||
      res.jobTimedOut ||
      res.newlyTriggeredIssues.length > 0
    ) {
      set({
        ...(sameSafetyNet ? {} : { safetyNet: res.summary }),
        ...(sameCooldowns ? {} : { safetyCooldowns: res.nextCooldowns }),
        ...(sessionChanged ? { session: nextSession } : {}),
      });
    }

    for (const issue of res.newlyTriggeredIssues) {
      pushLog('devices', issue.title, issue.subtitle, issue.severity);
      dispatchAlertEngine(
        {
          type: 'TRIGGER_ALERT',
          id: makeId('alert-sn'),
          patternId: issue.patternId,
          title: issue.title,
          subtitle: issue.subtitle,
          confirmLabel:
            issue.code === 'job_heartbeat_lost'
              ? 'Checking error'
              : issue.code === 'band_disconnected'
                ? 'Reconnect wristband'
                : 'Got it',
          sourceType: 'safety_net',
          sourceId: issue.deviceOrJobId,
        },
        nowMs,
      );
    }
  };

  const applySessionEffects = (
    effects: ReturnType<typeof sessionReducer>['effects'],
    nowMs: number,
  ) => {
    for (const eff of effects) {
      if (eff.type === 'TRIGGER_ALERT') {
        dispatchAlertEngine(
          {
            type: 'TRIGGER_ALERT',
            id: makeId('alert-sess'),
            patternId: eff.patternId,
            title: eff.title,
            subtitle: eff.subtitle,
            confirmLabel: eff.confirmLabel,
            sourceType: eff.sourceType,
            sourceId: eff.sourceId,
            initialStage: eff.initialStage,
          },
          nowMs,
        );
      } else if (eff.type === 'ADVANCE_ALERT_STAGE') {
        const { alertEngine, session } = get();
        const alert = alertEngine.alerts.find(
          (a) =>
            a.sourceId === session.id &&
            a.patternId === 'TIMER_JOB_WAKEUP' &&
            (a.status === 'active' || a.status === 'escalated_phone'),
        );
        if (alert) dispatchAlertEngine({ type: 'ADVANCE_STAGE', alertId: alert.id }, nowMs);
        else if (session.id)
          dispatchAlertEngine(
            {
              type: 'TRIGGER_ALERT',
              id: makeId('alert-sess'),
              patternId: 'TIMER_JOB_WAKEUP',
              title: session.config?.title ?? 'Session',
              subtitle: Math.ceil(session.remainingSec / 60) + ' min remaining',
              confirmLabel: 'Got it',
              sourceType: 'session',
              sourceId: session.id,
              initialStage: eff.stage,
            },
            nowMs,
          );
      } else if (eff.type === 'LOG_ACTIVITY') {
        pushLog(eff.category, eff.title, eff.subtitle, eff.severity);
      }
    }
  };

  const resetAccount = () => {
    const { transport, themeMode, locale, physical } = get();
    lifecycle.themeChosenLocally = false;
    lifecycle.lastSessionStartAtMs = null;
    lifecycle.bypassDuplicateStartGuard = false;
    lifecycle.unsubscribeRealtime?.();
    lifecycle.unsubscribeRealtime = null;
    clearPreviewTimer();
    stopLocalAlertOutput();
    void physical?.disconnectBand().catch(() => undefined);
    void transport.stopHaptic().catch(() => undefined);
    void transport.disconnectBand().catch(() => undefined);
    set({
      ...api.getInitialState(),
      transport: createTransport(),
      authReady: true,
      themeMode,
      locale,
    });
  };
  return {
    get,
    set,
    lifecycle,
    clearPreviewTimer,
    pushLog,
    onVibrationStatus,
    dispatchAlertEngine,
    runSafetyNetCheck,
    applySessionEffects,
    resetAccount,
  };
}
export type Runtime = ReturnType<typeof createRuntime>;
