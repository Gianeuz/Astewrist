import { changeTheme } from '../theme/changeTheme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { type AlertOutputMode } from '@astewrist/core';
import { unlockLocalAlertAudio } from '../services/haptics';
import { type Runtime, navigationTourKey, onboardingKey, AstewristStoreState } from './runtime';
export function preferencesSlice({
  get,
  set,
  lifecycle,
  pushLog,
  dispatchAlertEngine,
  runSafetyNetCheck,
}: Runtime): Pick<
  AstewristStoreState,
  | 'hasCompletedOnboarding'
  | 'navigationTourPending'
  | 'finishNavigationTour'
  | 'welcomePreviewMinutes'
  | 'themeMode'
  | 'locale'
  | 'profileName'
  | 'studentCourse'
  | 'alertOutputMode'
  | 'toneStyle'
  | 'earbudsVolumePct'
  | 'vibrationStrengthPct'
  | 'phoneFallbackEnabled'
  | 'protectionEnabled'
  | 'permissions'
  | 'completeOnboarding'
  | 'resetOnboarding'
  | 'setWelcomePreviewMinutes'
  | 'grantPermission'
  | 'setThemeMode'
  | 'setLocale'
  | 'setAlertOutputMode'
  | 'setToneStyle'
  | 'setEarbudsVolume'
  | 'setVibrationStrength'
  | 'setPhoneFallbackEnabled'
  | 'toggleProtection'
  | 'restoreProtection'
  | 'clearToast'
> {
  return {
    hasCompletedOnboarding: false,
    navigationTourPending: false,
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
    permissions: { bluetooth: false, notifications: false },
    finishNavigationTour: (result) => {
      const { cloudUserId, guestMode } = get();
      if (!cloudUserId && !guestMode) return;
      set({ navigationTourPending: false });
      void AsyncStorage.setItem(navigationTourKey(cloudUserId), result).catch(() => undefined);
    },
    completeOnboarding: (options) => {
      const { cloudUserId: id, navigationTourPending } = get();
      if (options?.skipTour) get().finishNavigationTour('skipped');
      else if (id && navigationTourPending) {
        // A restarted app can distinguish interrupted tours from pre-tour accounts.
        void AsyncStorage.setItem(navigationTourKey(id), 'pending').catch(() => undefined);
      }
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
      lifecycle.themeChosenLocally = true;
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

    clearToast: () => set({ lastToastMessage: null }),
  };
}
