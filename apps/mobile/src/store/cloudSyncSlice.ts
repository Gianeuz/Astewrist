import AsyncStorage from '@react-native-async-storage/async-storage';
import { accountRole, emailRedirectTo, isCvsuEmail, needsConfirmation } from '../services/account';
import { t, sessionReducer } from '@astewrist/core';
import {
  createLiveCliPairingCode,
  ensureCloudProfile,
  fetchCloudSnapshot,
  getSupabaseClient,
  recoveryPage,
  isSupabaseConfigured,
  revokeCliHostToken,
  sendCloudTestJobEvent,
  subscribeToAstewristRealtime,
} from '../services/supabase';
import { type Runtime, navigationTourKey, onboardingKey, AstewristStoreState, generate6DigitCode } from './runtime';

export function validPairingCode(code: string, expiresAt: string | null, now: number) {
  return /^\d{6}$/.test(code) && Date.parse(expiresAt ?? '') > now;
}

export function cloudSyncSlice({
  get,
  set,
  lifecycle,
  applySessionEffects,
  resetAccount,
}: Runtime): Pick<
  AstewristStoreState,
  | 'cliPairingCode'
  | 'guestMode'
  | 'continueAsGuest'
  | 'authReady'
  | 'cloudConfigured'
  | 'loadingSnapshot'
  | 'loadingPairingCode'
  | 'cloudStatus'
  | 'cloudUserId'
  | 'cloudEmail'
  | 'cloudError'
  | 'realtimeStatus'
  | 'cliCodeExpiresAt'
  | 'cliCodeIsLive'
  | 'pairedCliHosts'
  | 'initCloudAuth'
  | 'signInCloud'
  | 'signUpCloud'
  | 'signOutCloud'
  | 'refreshCloudSnapshot'
  | 'revokeCliHost'
  | 'testCloudJobRoundtrip'
  | 'regenerateCliPairingCode'
> {
  let pairingRequest = 0;
  let pairingError: string | null = null;
  // A new login can have the same user ID as an earlier, still pending request.
  let revision = 0;
  const accountGuard = (userId: string | null) => {
    const started = revision;
    return () => started === revision && get().cloudUserId === userId;
  };
  return {
    cliPairingCode: '482915',
    guestMode: false,
    continueAsGuest: () => {
      if (get().cloudUserId || recoveryPage || get().cloudStatus === 'connecting') return;
      set({ guestMode: true, hasCompletedOnboarding: true, cloudError: null });
      void AsyncStorage.getItem(navigationTourKey(null))
        .then((saved) => {
          if (get().guestMode && !saved) set({ navigationTourPending: true });
        })
        .catch(() => undefined);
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

      let disposed = false;
      let attached = false;
      // Never trap users on the launch splash if a stored expired token stalls
      // refreshing over slow/offline mobile data before INITIAL_SESSION fires.
      const authReadyFallback = setTimeout(() => {
        if (!disposed && !get().authReady) {
          set({ authReady: true, cloudStatus: 'offline_demo' });
        }
      }, 2500);
      const attachUser = async (
        userId: string,
        email: string | null,
        displayName: unknown,
        onboarded: boolean,
        navigationTourPending: boolean,
      ) => {
        const name = typeof displayName === 'string' ? displayName.trim() : '';
        const current = accountGuard(userId);
        attached = true;
        pairingError = null;
        set((state) => ({
          authReady: true,
          hasCompletedOnboarding: onboarded,
          navigationTourPending,
          cloudStatus: 'connecting',
          loadingSnapshot: true,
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

          if (!current()) return;
          await get().refreshCloudSnapshot();
        } catch {
          if (current()) set({ cloudError: 'Could not load account data.' });
        } finally {
          if (current()) set({ loadingSnapshot: false });
        }
        if (!current()) return;

        lifecycle.unsubscribeRealtime?.();
        lifecycle.unsubscribeRealtime = subscribeToAstewristRealtime(userId, {
          onCliJobEvent: (payload) => {
            if (!current()) return;
            const nowMs = Date.now();
            const res = sessionReducer(get().session, { type: 'CLI_JOB_EVENT', payload }, nowMs);
            set({ session: res.state });
            applySessionEffects(res.effects, nowMs);
          },
          onRemoteLogInserted: (entry) => {
            if (!current()) return;
            set((curr) => {
              if (curr.activityLogs.some((item) => item.id === entry.id)) return curr;
              return { activityLogs: [entry, ...curr.activityLogs].slice(0, 80) };
            });
          },
          onStatusChange: (status) => {
            if (!current()) return;
            set({ realtimeStatus: status });
          },
        });

        if (current()) set({ cloudStatus: 'connected' });
      };

      const detachUser = (leavingGuest = false) => {
        attached = false;
        const { cloudUserId } = get();
        if (!cloudUserId && !leavingGuest) {
          set({ authReady: true, cloudStatus: 'offline_demo' });
          return;
        }
        resetAccount();
      };

      const { data: authSub } = client.auth.onAuthStateChange((_event, session) => {
        if (disposed) return;
        clearTimeout(authReadyFallback);
        const user = session?.user;
        if (!user || accountRole(user) !== 'student') {
          revision++;
          detachUser();
          if (user) {
            set({
              cloudError: t(get().locale, isCvsuEmail(user.email) ? 'auth.confirm' : 'auth.domain'),
            });
          }
          return;
        }
        // Token refresh retains this listener. A remount needs a new subscription.
        const previous = get().cloudUserId;
        if (attached && previous === user.id) return;
        const current = ++revision;
        if (previous && previous !== user.id) detachUser();
        void Promise.all([
          AsyncStorage.getItem(onboardingKey(user.id)).catch(() => null),
          AsyncStorage.getItem(navigationTourKey(user.id)).catch(() => null),
        ]).then(([saved, tour]) => {
          if (revision !== current) return;
          if (get().guestMode) detachUser(true);
          void attachUser(
            user.id,
            user.email ?? null,
            user.user_metadata?.display_name,
            saved === '1',
            tour === 'pending' || (!tour && saved !== '1'),
          );
        });
      });

      return () => {
        if (disposed) return;
        disposed = true;
        clearTimeout(authReadyFallback);
        revision++;
        authSub.subscription.unsubscribe();
        lifecycle.unsubscribeRealtime?.();
        lifecycle.unsubscribeRealtime = null;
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
        const key = error.status === 429 ? 'auth.wait'
          : error.code === 'invalid_credentials' || error.status === 400 ? 'auth.denied' : 'auth.retry';
        set({ cloudStatus: 'offline_demo', cloudError: t(get().locale, key) });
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
        const key = error.status === 429 ? 'auth.wait'
          : error.code === 'weak_password' ? 'auth.weakPassword' : 'auth.signupFailed';
        set({ cloudStatus: 'offline_demo', cloudError: t(get().locale, key) });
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
      if (get().guestMode || !client) {
        revision++;
        resetAccount();
        return;
      }
      const current = accountGuard(get().cloudUserId);
      try {
        const { error } = await client.auth.signOut({ scope: 'local' });
        if (error) throw error;
      } catch {
        if (current()) {
          set({
            cloudError: get().locale === 'fil'
              ? 'Hindi ka nakapag-sign out. Subukan ulit.'
              : 'Could not sign out. Please try again.',
          });
        }
        return;
      }
      if (current()) {
        revision++;
        resetAccount();
      }
    },

    refreshCloudSnapshot: async () => {
      const uid = get().cloudUserId;
      if (!uid) return;
      const current = accountGuard(uid);
      const snap = await fetchCloudSnapshot(uid);
      if (!current()) return;
      set((s) => ({
        profileName: snap.profile?.displayName ?? s.profileName,
        studentCourse: snap.profile?.studentCourse ?? s.studentCourse,
        locale: snap.profile?.locale ?? s.locale,
        themeMode: lifecycle.themeChosenLocally
          ? s.themeMode
          : (snap.profile?.theme ?? s.themeMode),
        vibrationStrengthPct: snap.profile?.vibrationStrength ?? s.vibrationStrengthPct,
        phoneFallbackEnabled: snap.profile?.phoneFallbackEnabled ?? s.phoneFallbackEnabled,
        protectionEnabled: snap.profile?.protectionEnabled ?? s.protectionEnabled,
        activityLogs: snap.logs.length > 0 ? snap.logs : s.activityLogs,
        pairedCliHosts: snap.cliHosts,
      }));
    },

    revokeCliHost: async (tokenId) => {
      const uid = get().cloudUserId;
      if (!uid) return;
      const current = accountGuard(uid);
      set({ cloudError: null, lastToastMessage: null });
      try {
        await revokeCliHostToken(tokenId);
      } catch {
        if (!current()) return;
        set({
          cloudError: get().locale === 'fil'
            ? 'Hindi makumpirma ang pag-alis ng access ng laptop. Suriin ang koneksyon at subukan ulit.'
            : 'Could not confirm that laptop access was revoked. Check your connection and try again.',
        });
        return;
      }
      if (!current()) return;
      set((s) => ({
        pairedCliHosts: s.pairedCliHosts.filter((h) => h.id !== tokenId),
        lastToastMessage: s.locale === 'fil' ? 'Inalis ang access ng laptop.' : 'Laptop access revoked.',
      }));
    },

    testCloudJobRoundtrip: async () => {
      const uid = get().cloudUserId;
      if (!uid) return;
      const current = accountGuard(uid);
      set({ cloudError: null, lastToastMessage: null });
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
        if (!current()) return;
        set({
          lastToastMessage: get().locale === 'fil'
            ? 'Naipadala ang test event. Tingnan ang Activity Log.'
            : 'Test event sent. Check the Activity Log for delivery.',
        });
      } catch {
        if (!current()) return;
        set({
          cloudError: get().locale === 'fil'
            ? 'Hindi naipadala ang test event. Suriin ang koneksyon at subukan ulit.'
            : 'Could not send the test event. Check your connection and try again.',
        });
      }
    },

    regenerateCliPairingCode: async (trigger = 'refresh') => {
      const { cloudUserId, loadingPairingCode, cliCodeIsLive, cliPairingCode, cliCodeExpiresAt } =
        get();
      if (!cloudUserId || loadingPairingCode) return;
      if (
        trigger === 'open' &&
        cliCodeIsLive &&
        validPairingCode(cliPairingCode, cliCodeExpiresAt, Date.now())
      ) return;

      // Reset clears loading. The request ID also guards a later login by the same user.
      const request = ++pairingRequest;
      const current = () =>
        request === pairingRequest && get().cloudUserId === cloudUserId && get().loadingPairingCode;
      set({ loadingPairingCode: true });
      try {
        const live = await createLiveCliPairingCode();
        if (!current()) return;
        const clearError = pairingError && get().cloudError === pairingError;
        pairingError = null;
        set({
          cliPairingCode: live.code,
          cliCodeExpiresAt: live.expiresAt,
          cliCodeIsLive: true,
          loadingPairingCode: false,
          ...(clearError && { cloudError: null }),
          ...(trigger === 'refresh' && {
            lastToastMessage:
              get().locale === 'fil' ? 'Handa na ang bagong code.' : 'New pairing code ready.',
          }),
        });
      } catch {
        if (!current()) return;
        pairingError = t(get().locale, 'auth.pairingFailed');
        set({
          cloudError: pairingError,
          loadingPairingCode: false,
          cliPairingCode: generate6DigitCode(),
          cliCodeIsLive: false,
          cliCodeExpiresAt: null,
        });
      }
    },
  };
}
