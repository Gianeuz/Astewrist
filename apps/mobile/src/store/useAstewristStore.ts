import { Platform } from 'react-native';
import { changeTheme } from '../theme/changeTheme';
import { chooseBand, type BrowserBand } from '../services/browserBand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { accountRole, emailRedirectTo, isCvsuEmail, needsConfirmation } from '../services/account';
import { create } from 'zustand';
import type { VibrationStatus } from '../services/webVibration';
import {
  HAPTIC_PATTERNS,
  t,
  alertEngineReducer,
  createInitialAlertEngineState,
  createInitialSessionState,
  evaluateSafetyNet,
  getScaledIntensity,
  getTopActiveAlert,
  getWaveformDurationMs,
  resolveEffectiveAlertOutput,
  sessionReducer,
  type ActiveSessionState,
  type ActivityLogCategory,
  type ActivityLogEntry,
  type AlertEngineState,
  type AlertItem,
  type AlertOutputMode,
  type AlertToneStyle,
  type BandDevice,
  type CliJobEvent,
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
import {
  playAlertOutput,
  stopLocalAlertOutput,
  unlockLocalAlertAudio,
} from '../services/haptics';
import {
  createLiveCliPairingCode,
  ensureCloudProfile,
  fetchCloudSnapshot,
  getSupabaseClient,
  recoveryPage,
  insertLogInCloud,
  isSupabaseConfigured,
  recordSessionStartInCloud,
  revokeCliHostToken,
  sendCloudTestJobEvent,
  subscribeToAstewristRealtime,
  type PairedCliHost,
} from '../services/supabase';

const nowSeed = Date.now();

const createTransport = () => new SimulatedBleTransport({
  scanDelayMs: 650,
  initialConnected: false,
});

const onboardingKey = (id: string) => 'pabantay:onboarding:' + id;

const INITIAL_BAND: BandDevice = {
  id: 'pabantay-band-sim-01',
  name: 'Astewrist Band',
  connectionState: 'disconnected',
  batteryPct: 0,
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

export interface AstewristStoreState {
  // Preferences & Onboarding
  hasCompletedOnboarding: boolean;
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
  completeOnboarding: () => void;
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
  regenerateCliPairingCode: () => Promise<void>;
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
  sessionPreset: { mode: SessionMode; revision: number };
  prepareSession: (mode: SessionMode) => void;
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

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function generate6DigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function getRuntimeAlertCapabilities() {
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

const INITIAL_SESSION = createInitialSessionState();

const INITIAL_SAFETY_NET = evaluateSafetyNet({
  protectionEnabled: true,
  band: INITIAL_BAND,
  activeJob: INITIAL_SESSION.activeJob,
  nowMs: nowSeed,
  cooldowns: {},
}).summary;

export const useAstewristStore = create<AstewristStoreState>((set, get, api) => {
  // A manual choice takes priority over delayed profile reads and token refreshes.
  let themeChosenLocally = false;
  let unsubscribeRealtime: (() => void) | null = null;
  let previewCleanupTimer: ReturnType<typeof setTimeout> | null = null;
  let lastSessionStartAtMs: number | null = null;
  let bypassDuplicateStartGuard = false;

  const clearPreviewTimer = () => {
    if (previewCleanupTimer) {
      clearTimeout(previewCleanupTimer);
      previewCleanupTimer = null;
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
            previewCleanupTimer = setTimeout(() => {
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
    const res = alertEngineReducer(get().alertEngine, event, nowMs);
    set({ alertEngine: res.state });
    applyAlertEffects(res.effects);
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
        status: s.session.id ? 'alerting' : s.session.status,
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

  const applySessionEffects = (effects: ReturnType<typeof sessionReducer>['effects'], nowMs: number) => {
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

  return {
    hasCompletedOnboarding: false,
    welcomePreviewMinutes: null,
    themeMode: 'dark',
    locale: 'en',
    profileName: '',
    studentCourse: '',
    alertOutputMode: 'wristband',
    toneStyle: 'soft_toot',
    earbudsVolumePct: 70,
    vibrationStrengthPct: 75,
    phoneFallbackEnabled: true,
    protectionEnabled: true,
    demoModeEnabled: true,
    demoDrawerOpen: false,
    cliPairingCode: '482915',
    permissions: { bluetooth: false, notifications: false },

    guestMode: false,
    continueAsGuest: () => {
      if (get().cloudUserId || recoveryPage || get().cloudStatus === 'connecting') return;
      set({ guestMode: true, hasCompletedOnboarding: true, cloudError: null });
    },
    authReady: false,
    cloudConfigured: isSupabaseConfigured(),
    loadingSnapshot: false,
    loadingPairingCode: false,
    cloudStatus: 'offline_demo',
    cloudUserId: null,
    cloudEmail: null,
    cloudError: null,
    realtimeStatus: 'IDLE',
    cliCodeExpiresAt: null,
    cliCodeIsLive: false,
    pairedCliHosts: [],

    physical: null,
    transport: createTransport(),
    band: INITIAL_BAND,
    bandFoundNearby: false,
    activeHaptic: null,
    localPlayback: null,
    vibrationStatus: null,
    lastToastMessage: null,

    session: INITIAL_SESSION,
    alertEngine: createInitialAlertEngineState({
      bandConnection: INITIAL_BAND.connectionState,
      alertOutputMode: 'wristband',
      userStrengthPct: 75,
      phoneFallbackEnabled: true,
    }),
    safetyNet: INITIAL_SAFETY_NET,
    safetyCooldowns: {},
    activityLogs: [],

    initializeTransportListeners: () => {
      const { transport } = get();
      const unsubConn = transport.onBandConnectionChange((connectionState) => {
        if (get().physical) return;
        const nowMs = Date.now();
        set((s) => ({
          band: {
            ...s.band,
            connectionState,
            // Finishing a scan is not a dropped connection.
            disconnectedSinceMs:
              connectionState === 'connected'
                ? null
                : s.band.connectionState === 'connected'
                  ? nowMs
                  : s.band.disconnectedSinceMs,
          },
          activeHaptic: connectionState === 'connected' ? s.activeHaptic : null,
          lastToastMessage: connectionState === 'disconnected' ? null : s.lastToastMessage,
        }));
        dispatchAlertEngine({ type: 'BAND_CONNECTION_CHANGED', connectionState }, nowMs);
        runSafetyNetCheck(nowMs);
      });

      const unsubTap = transport.onBandTap(() => {
        get().confirmTopAlert('wristband_tap');
      });

      const unsubHaptic = transport.onHapticCommand((evt) => {
        if (get().physical) return;
        if (!evt || get().band.connectionState === 'connected') set({ activeHaptic: evt });
      });

      const unsubTelemetry = transport.onTelemetry((packet) => {
        const nowMs = packet.timestampMs;
        if (get().physical) return;
        if (get().band.connectionState !== 'connected' || packet.id !== get().band.id) return;
        set((s) => ({
          band: {
            ...s.band,
            batteryPct: packet.batteryPct,
            rssiDbm: packet.rssiDbm,
            lastSyncedAtMs: nowMs,
          },
        }));
        runSafetyNetCheck(nowMs);
      });

      return () => {
        unsubConn();
        unsubTap();
        unsubHaptic();
        unsubTelemetry();
        clearPreviewTimer();
        stopLocalAlertOutput();
      };
    },

    initCloudAuth: () => {
      const client = getSupabaseClient();
      if (!client) {
        set({ authReady: true, cloudConfigured: false, cloudStatus: 'offline_demo' });
        return () => undefined;
      }

      // Only the password form may consume an emailed recovery session.
      if (recoveryPage) {
        set({ authReady: true });
        return () => undefined;
      }

      const attachUser = async (
        userId: string,
        email: string | null,
        displayName: unknown,
        onboarded: boolean,
      ) => {
        const name = typeof displayName === 'string' ? displayName.trim() : '';
        set((state) => ({
          authReady: true,
          hasCompletedOnboarding: onboarded,
          cloudStatus: 'connecting',
          loadingSnapshot: true,
          loadingPairingCode: true,
          cloudUserId: userId,
          cloudEmail: email,
          cloudError: null,
          profileName: state.cloudUserId === userId ? state.profileName : name,
          studentCourse: state.cloudUserId === userId ? state.studentCourse : '',
        }));
        const s = get();
        try {
          await ensureCloudProfile(userId, {
            displayName: s.profileName,
            studentCourse: s.studentCourse,
            locale: s.locale,
            theme: s.themeMode,
            vibrationStrength: s.vibrationStrengthPct,
            phoneFallbackEnabled: s.phoneFallbackEnabled,
            protectionEnabled: s.protectionEnabled,
          });

          if (get().cloudUserId !== userId) return;
          await get().refreshCloudSnapshot();
        } catch {
          if (get().cloudUserId === userId) set({ cloudError: 'Could not load account data.' });
        } finally {
          if (get().cloudUserId === userId) set({ loadingSnapshot: false });
        }
        if (get().cloudUserId !== userId) return;

        unsubscribeRealtime?.();
        unsubscribeRealtime = subscribeToAstewristRealtime(userId, {
          onCliJobEvent: (payload) => {
            if (get().cloudUserId !== userId) return;
            const nowMs = Date.now();
            const res = sessionReducer(get().session, { type: 'CLI_JOB_EVENT', payload }, nowMs);
            set({ session: res.state });
            applySessionEffects(res.effects, nowMs);
          },
          onRemoteLogInserted: (entry) => {
            if (get().cloudUserId !== userId) return;
            set((curr) => {
              if (curr.activityLogs.some((item) => item.id === entry.id)) return curr;
              return { activityLogs: [entry, ...curr.activityLogs].slice(0, 80) };
            });
          },
          onStatusChange: (status) => {
            if (get().cloudUserId !== userId) return;
            set({ realtimeStatus: status });
          },
        });

        // Automatically mint a real 6-digit pairing code when signed in
        try {
          const live = await createLiveCliPairingCode();
          if (get().cloudUserId !== userId) return;
          set({
            cliPairingCode: live.code,
            cliCodeExpiresAt: live.expiresAt,
            cliCodeIsLive: true,
          });
        } catch {
          // Keep existing fallback code if edge function unreachable
        }

        if (get().cloudUserId === userId)
          set({ cloudStatus: 'connected', loadingPairingCode: false });
      };

      const detachUser = (leavingGuest = false) => {
        const { cloudUserId, transport, themeMode, locale } = get();
        if (!cloudUserId && !leavingGuest) {
          set({ authReady: true, cloudStatus: 'offline_demo' });
          return;
        }
        themeChosenLocally = false;
        lastSessionStartAtMs = null;
        unsubscribeRealtime?.();
        unsubscribeRealtime = null;
        clearPreviewTimer();
        stopLocalAlertOutput();
        void get()
          .physical?.disconnectBand()
          .catch(() => undefined);
        void transport.stopHaptic().catch(() => undefined);
        void transport.disconnectBand().catch(() => undefined);
        // Reset account-owned data and simulated devices before another login.
        set({
          ...api.getInitialState(),
          transport: createTransport(),
          authReady: true,
          themeMode,
          locale,
        });
      };

      // Ignore pending storage reads after a sign-out or account switch.
      let revision = 0;
      const { data: authSub } = client.auth.onAuthStateChange((_event, session) => {
        const current = ++revision;
        const user = session?.user;
        if (!user || accountRole(user) !== 'student') {
          detachUser();
          if (user) {
            set({
              cloudError: t(get().locale, isCvsuEmail(user.email) ? 'auth.confirm' : 'auth.domain'),
            });
          }
          return;
        }
        if (get().cloudUserId === user.id) return;
        if (get().cloudUserId) detachUser();
        void AsyncStorage.getItem(onboardingKey(user.id))
          .catch(() => null)
          .then((saved) => {
            if (revision !== current) return;
            if (get().guestMode) detachUser(true);
            void attachUser(
              user.id,
              user.email ?? null,
              user.user_metadata?.display_name,
              saved === '1',
            );
          });
      });

      return () => {
        revision++;
        authSub.subscription.unsubscribe();
        unsubscribeRealtime?.();
        unsubscribeRealtime = null;
      };
    },

    signInCloud: async (email, password) => {
      if (!isCvsuEmail(email.trim())) {
        set({ cloudError: t(get().locale, 'auth.domain') });
        return;
      }
      const client = getSupabaseClient();
      if (!client) return;
      set({ cloudStatus: 'connecting', cloudError: null });
      const { error } = await client.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error && needsConfirmation(error)) {
        set({ cloudStatus: 'offline_demo', cloudError: null });
        return 'confirm';
      }
      if (error) {
        set({ cloudStatus: 'offline_demo', cloudError: error.message });
      } else {
        set({ lastToastMessage: 'Signed in — Supabase Cloud Sync & Realtime active.' });
      }
    },

    signUpCloud: async (email, password, displayName) => {
      if (!isCvsuEmail(email.trim())) {
        set({ cloudError: t(get().locale, 'auth.domain') });
        return;
      }
      const client = getSupabaseClient();
      if (!client) return;
      set({ cloudStatus: 'connecting', cloudError: null });
      const { data, error } = await client.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo,
          data: {
            pabantay_signup: true,
            ...(displayName?.trim() ? { display_name: displayName.trim() } : {}),
          },
        },
      });
      if (error) {
        set({ cloudStatus: 'offline_demo', cloudError: error.message });
      } else if (!data.session) {
        set({
          cloudStatus: 'offline_demo',
          lastToastMessage: 'Account created — check your email to confirm, then sign in.',
        });
      } else {
        set({ lastToastMessage: 'Account created & connected to Supabase Cloud Sync.' });
      }
    },

    signOutCloud: async () => {
      const client = getSupabaseClient();
      if (!client) return;
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) set({ cloudError: error.message });
    },

    refreshCloudSnapshot: async () => {
      const uid = get().cloudUserId;
      if (!uid) return;
      const snap = await fetchCloudSnapshot(uid);
      if (get().cloudUserId !== uid) return;
      set((s) => ({
        profileName: snap.profile?.displayName ?? s.profileName,
        studentCourse: snap.profile?.studentCourse ?? s.studentCourse,
        locale: snap.profile?.locale ?? s.locale,
        themeMode: themeChosenLocally ? s.themeMode : (snap.profile?.theme ?? s.themeMode),
        vibrationStrengthPct: snap.profile?.vibrationStrength ?? s.vibrationStrengthPct,
        phoneFallbackEnabled: snap.profile?.phoneFallbackEnabled ?? s.phoneFallbackEnabled,
        protectionEnabled: snap.profile?.protectionEnabled ?? s.protectionEnabled,
        activityLogs: snap.logs.length > 0 ? snap.logs : s.activityLogs,
        pairedCliHosts: snap.cliHosts,
      }));
    },

    revokeCliHost: async (tokenId) => {
      await revokeCliHostToken(tokenId);
      set((s) => ({
        pairedCliHosts: s.pairedCliHosts.filter((h) => h.id !== tokenId),
        lastToastMessage: 'CLI host token revoked.',
      }));
    },

    testCloudJobRoundtrip: async () => {
      try {
        await sendCloudTestJobEvent({
          jobId: `cloud-test-${Date.now()}`,
          event: 'job.crashed',
          command: 'python train.py --epochs 50',
          label: 'Cloud Realtime Test (CUDA OOM)',
          hostName: 'supabase-edge-test',
          progressPct: 86,
          exitCode: 137,
          errorSummary: 'Live cloud roundtrip verified via job events + Realtime',
          laptopBatteryPct: 54,
        });
        set({
          lastToastMessage: 'Cloud webhook sent -> awaiting Supabase Realtime push!',
        });
      } catch (err) {
        set({
          cloudError: err instanceof Error ? err.message : 'Cloud webhook test failed',
        });
      }
    },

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

    completeOnboarding: () => {
      const id = get().cloudUserId;
      if (id) void AsyncStorage.setItem(onboardingKey(id), '1').catch(() => undefined);
      set({ hasCompletedOnboarding: true });
    },
    resetOnboarding: () => {
      const id = get().cloudUserId;
      if (id) void AsyncStorage.removeItem(onboardingKey(id)).catch(() => undefined);
      set({ hasCompletedOnboarding: false });
    },
    setWelcomePreviewMinutes: (minutes) => {
      if (!Number.isFinite(minutes) || minutes <= 0) return;
      set({ welcomePreviewMinutes: Math.round(minutes) });
    },
    grantPermission: (key) => set((s) => ({ permissions: { ...s.permissions, [key]: true } })),
    setThemeMode: (themeMode) => {
      themeChosenLocally = true;
      changeTheme(() => set({ themeMode }));
    },
    setLocale: (locale) => set({ locale }),

    setAlertOutputMode: (mode) => {
      if (mode === 'earbuds_tone' || mode === 'phone_and_earbuds') {
        void unlockLocalAlertAudio();
      }
      const modeNames: Record<AlertOutputMode, string> = {
        wristband: 'BLE Wristband',
        phone_vibrate: 'Phone Vibration (no wristband needed)',
        earbuds_tone: 'Earbuds Chime (mimics vibration rhythm)',
        phone_and_earbuds: 'Phone Vibration + Earbuds Chime',
      };
      set({
        alertOutputMode: mode,
        vibrationStatus: null,
        lastToastMessage: `Alert output: ${modeNames[mode]}`,
      });
      dispatchAlertEngine({ type: 'SET_PREFERENCES', alertOutputMode: mode });
      pushLog(
        'devices',
        `Alert output set to ${modeNames[mode]}`,
        'All 6 alert rhythms routed to active output',
        'info',
      );
      runSafetyNetCheck(Date.now());
    },

    setToneStyle: (toneStyle) => {
      void unlockLocalAlertAudio();
      set({ toneStyle });
    },

    setEarbudsVolume: (pct) => {
      const clamped = Math.max(25, Math.min(100, Math.round(pct)));
      set({ earbudsVolumePct: clamped });
    },

    setVibrationStrength: (pct) => {
      const clamped = Math.max(25, Math.min(100, Math.round(pct)));
      set({ vibrationStrengthPct: clamped });
      dispatchAlertEngine({ type: 'SET_PREFERENCES', userStrengthPct: clamped });
    },

    setPhoneFallbackEnabled: (enabled) => {
      set({ phoneFallbackEnabled: enabled });
      dispatchAlertEngine({ type: 'SET_PREFERENCES', phoneFallbackEnabled: enabled });
    },

    stopActiveFeedback: () => {
      clearPreviewTimer();
      void (get().physical ?? get().transport).stopHaptic().catch(() => undefined);
      stopLocalAlertOutput();
      set({ localPlayback: null });
    },

    toggleProtection: () => {
      const next = !get().protectionEnabled;
      set({ protectionEnabled: next });
      if (!next) {
        dispatchAlertEngine({ type: 'DISMISS_ALL' });
        pushLog('devices', 'Master protection paused', 'Safety Net alerts paused', 'warning');
      } else {
        pushLog(
          'devices',
          'Master protection restored',
          'Alert output and Safety Net active',
          'success',
        );
      }
      runSafetyNetCheck(Date.now());
    },

    restoreProtection: async () => {
      set({ protectionEnabled: true });
      const mode = get().alertOutputMode;
      if (mode === 'wristband' && get().band.connectionState !== 'connected') {
        await get().connectBand();
      }
      pushLog(
        'devices',
        'Protection restored',
        mode === 'wristband'
          ? 'Wristband reconnected · All guards online'
          : 'Phone / Earbuds alert output active · All guards online',
        'success',
      );
      runSafetyNetCheck(Date.now());
    },

    setDemoModeEnabled: (enabled) => set({ demoModeEnabled: enabled }),
    setDemoDrawerOpen: (open) => set({ demoDrawerOpen: open }),
    regenerateCliPairingCode: async () => {
      const { cloudUserId, loadingPairingCode } = get();
      if (loadingPairingCode) return;
      if (cloudUserId) {
        set({ loadingPairingCode: true });
        try {
          const live = await createLiveCliPairingCode();
          if (get().cloudUserId !== cloudUserId) return;
          set({
            cliPairingCode: live.code,
            cliCodeExpiresAt: live.expiresAt,
            cliCodeIsLive: true,
            lastToastMessage: get().locale === 'fil' ? 'Handa na ang bagong code.' : 'New pairing code ready.',
          });
          return;
        } catch (err) {
          if (get().cloudUserId !== cloudUserId) return;
          set({
            cloudError: err instanceof Error ? err.message : 'Failed to mint pairing code',
          });
        } finally {
          if (get().cloudUserId === cloudUserId) set({ loadingPairingCode: false });
        }
      }
      set({ cliPairingCode: generate6DigitCode(), cliCodeIsLive: false });
    },
    clearToast: () => set({ lastToastMessage: null }),

    scanForBand: async () => {
      const found = await get().transport.scanForBand();
      set({ bandFoundNearby: Boolean(found) });
    },

    connectBand: async () => {
      if (get().physical || get().band.connectionState !== 'disconnected') return;
      set({ band: INITIAL_BAND });
      await get().transport.connectBand(get().band.id);
      if (get().band.connectionState !== 'connected') return;
      set({ bandFoundNearby: false, lastToastMessage: 'Simulated wristband connected.' });
      pushLog('devices', 'Simulated wristband connected', 'Demo link active', 'success');
      runSafetyNetCheck(Date.now());
    },

    pairBrowserBand: async () => {
      const before = get().transport;
      if (get().band.connectionState !== 'disconnected') return;
      set((s) => ({ band: { ...s.band, connectionState: 'connecting' } }));
      try {
        const physical = await chooseBand();
        if (before !== get().transport || !physical.device.gatt.connected) {
          await physical.disconnectBand();
          throw Error('Device unavailable');
        }
        physical.listen(
          () => get().confirmTopAlert('wristband_tap'),
          (level) => {
            if (get().physical === physical)
              set((s) => ({ band: { ...s.band, batteryPct: level, lastSyncedAtMs: Date.now() } }));
          },
          () => {
            if (get().physical !== physical) return;
            set({
              physical: null,
              activeHaptic: null,
              band: { ...INITIAL_BAND, disconnectedSinceMs: Date.now() },
            });
            dispatchAlertEngine({
              type: 'BAND_CONNECTION_CHANGED',
              connectionState: 'disconnected',
            });
          },
          (evt) => {
            if (get().physical === physical) set({ activeHaptic: evt });
          },
        );
        set({
          physical,
          band: {
            ...INITIAL_BAND,
            id: physical.device.id,
            name: physical.device.name || 'Astewrist Band',
            firmwareVersion: '',
            connectionState: 'connected',
            batteryPct: physical.level,
            lastSyncedAtMs: Date.now(),
          },
        });
        dispatchAlertEngine({ type: 'BAND_CONNECTION_CHANGED', connectionState: 'connected' });
        pushLog('devices', 'Bluetooth band connected', get().band.name, 'success');
      } catch (error) {
        if (before === get().transport) set({ band: INITIAL_BAND });
        throw error;
      }
    },
    disconnectBand: async () => {
      const physical = get().physical;
      if (physical) {
        try {
          await physical.disconnectBand();
        } catch {}
        if (get().physical === physical) {
          set({ physical: null, activeHaptic: null, band: INITIAL_BAND });
          dispatchAlertEngine({ type: 'BAND_CONNECTION_CHANGED', connectionState: 'disconnected' });
        }
        return;
      }
      await get().transport.disconnectBand();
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
        phoneFallbackEnabled:
          overrideOutputMode === 'wristband' ? true : s.phoneFallbackEnabled,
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
        previewCleanupTimer = setTimeout(() => {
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
        previewCleanupTimer = setTimeout(() => {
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

    findMyWristband: async () => {
      if (get().band.connectionState !== 'connected') return;
      await get().previewPattern('FIND_WRISTBAND', 3, 'Find My Wristband command sent.');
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
        !bypassDuplicateStartGuard &&
        isCurrentlyActive &&
        s0.session.id &&
        s0.session.config &&
        lastSessionStartAtMs !== null &&
        nowMs - lastSessionStartAtMs < 600 &&
        s0.session.config.mode === config.mode &&
        s0.session.config.title === config.title &&
        s0.session.config.durationMinutes === config.durationMinutes
      ) {
        return s0.session.id;
      }

      lastSessionStartAtMs = nowMs;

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
      bypassDuplicateStartGuard = true;
      try {
        return get().startSession(config);
      } finally {
        bypassDuplicateStartGuard = false;
      }
    },

    sessionPreset: { mode: 'deep_work', revision: 0 },
    prepareSession: (mode) => set((state) => ({
      sessionPreset: { mode, revision: state.sessionPreset.revision + 1 },
    })),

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
      const nowMs = Date.now();
      lastSessionStartAtMs = null;
      const res = sessionReducer(get().session, { type: 'END_SESSION' }, nowMs);
      set({ session: res.state, lastToastMessage: 'Session ended.' });
      applySessionEffects(res.effects, nowMs);
      dispatchAlertEngine({ type: 'DISMISS_ALL' }, nowMs);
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

    // --- Pitch / Capstone Demo Simulation Controls ---

    simulateWristbandTap: () => {
      if (get().band.connectionState !== 'connected') return;
      const transport = get().transport;
      if (transport instanceof SimulatedBleTransport) {
        transport.simulateBandTap('single');
      } else {
        get().confirmTopAlert('wristband_tap');
      }
    },

    demoAdvanceEscalation: () => {
      const nowMs = Date.now();
      const top = getTopActiveAlert(get().alertEngine);
      if (!top || top.patternId !== 'TIMER_JOB_WAKEUP') {
        const sessTitle = get().session.config?.title ?? 'Power Nap / Lab Checkpoint';
        const confirmLabel =
          get().session.config?.mode === 'lab_exam' ? 'Checkpoint noted' : "I'm awake";
        dispatchAlertEngine(
          {
            type: 'TRIGGER_ALERT',
            id: makeId('alert-demo-esc'),
            patternId: 'TIMER_JOB_WAKEUP',
            title: `${sessTitle} — Wake-Up Escalation`,
            subtitle: 'Stage 1 · Gentle pulse building faster and stronger.',
            confirmLabel,
            sourceType: 'session',
            sourceId: get().session.id ?? 'demo',
            initialStage: 1,
          },
          nowMs,
        );
        set((s) => ({
          session: {
            ...s.session,
            status: s.session.id ? 'alerting' : s.session.status,
            currentEscalationStage: 1,
          },
        }));
      } else {
        const nextStage: EscalationStage = top.stage === 1 ? 2 : 3;
        dispatchAlertEngine({ type: 'ADVANCE_STAGE', alertId: top.id }, nowMs);
        set((s) => ({
          session: { ...s.session, currentEscalationStage: nextStage },
        }));
      }
    },

    demoTriggerWellnessNudge: () => {
      const nowMs = Date.now();
      dispatchAlertEngine(
        {
          type: 'TRIGGER_ALERT',
          id: makeId('alert-demo-eye'),
          patternId: 'WELLNESS_NUDGE',
          title: '20-20-20 Eye Break & Hydration',
          subtitle: 'Gentle double tap · Look 20 ft away for 20s and drink water.',
          confirmLabel: 'Break taken',
          sourceType: 'session',
          sourceId: get().session.id ?? 'demo',
          initialStage: 1,
        },
        nowMs,
      );
    },

    demoTriggerJobScenario: (scenario) => {
      const nowMs = Date.now();
      const currentJob = get().session.activeJob;
      const jobId = currentJob?.id ?? 'job-demo-resnet';
      const command = currentJob?.command ?? 'python train.py --model resnet50 --epochs 50';
      const label = currentJob?.label ?? 'ResNet50 Fine-tune';

      if (scenario === 'heartbeat_lost') {
        set((s) => ({
          session: {
            ...s.session,
            activeJob: {
              id: jobId,
              command,
              label,
              hostName: 'thinkpad-arch',
              status: 'running',
              progressPct: currentJob?.progressPct ?? 74,
              etaSeconds: 420,
              exitCode: null,
              errorSummary: 'No SSH/CLI heartbeat received for 52s',
              laptopBatteryPct: 48,
              startedAtMs: nowMs - 20 * 60_000,
              lastHeartbeatAtMs: nowMs - 52_000,
              endedAtMs: null,
            },
          },
        }));
        runSafetyNetCheck(nowMs);
        return;
      }

      const payloadMap: Record<'started' | 'finishing' | 'completed' | 'oom', CliJobEvent> = {
        started: {
          jobId,
          event: 'job.started',
          command,
          label,
          hostName: 'thinkpad-arch',
          progressPct: 14,
          etaSeconds: 1800,
          laptopBatteryPct: 68,
        },
        finishing: {
          jobId,
          event: 'job.finishing',
          command,
          label,
          hostName: 'thinkpad-arch',
          progressPct: 94,
          etaSeconds: 95,
          laptopBatteryPct: 51,
        },
        completed: {
          jobId,
          event: 'job.completed',
          command,
          label,
          hostName: 'thinkpad-arch',
          progressPct: 100,
          etaSeconds: 0,
          exitCode: 0,
          laptopBatteryPct: 49,
        },
        oom: {
          jobId,
          event: 'job.crashed',
          command,
          label,
          hostName: 'thinkpad-arch',
          progressPct: 79,
          exitCode: 137,
          errorSummary: 'RuntimeError: CUDA out of memory (Tried to allocate 2.40 GiB)',
          laptopBatteryPct: 44,
        },
      };

      const res = sessionReducer(
        get().session,
        { type: 'CLI_JOB_EVENT', payload: payloadMap[scenario] },
        nowMs,
      );
      set({ session: res.state });
      applySessionEffects(res.effects, nowMs);
    },

    demoToggleBandDrop: () => {
      const transport = get().transport;
      if (get().band.connectionState === 'connected') {
        if (transport instanceof SimulatedBleTransport) {
          transport.simulateBandDrop();
        }
      } else {
        void get().connectBand();
      }
    },

    demoDrainBandBattery: () => {
      if (get().band.connectionState !== 'connected') return;
      const transport = get().transport;
      const nextBatt = get().band.batteryPct < 20 ? 84 : 15;
      if (transport instanceof SimulatedBleTransport) {
        transport.simulateBandBattery(nextBatt);
      }
    },
  };
});

export function selectTopAlert(state: AstewristStoreState): AlertItem | null {
  return getTopActiveAlert(state.alertEngine);
}
