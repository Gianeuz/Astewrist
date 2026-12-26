import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SessionConfig } from '@astewrist/core';

const { mockPlayAlertOutput, mockStopLocalAlertOutput, mockUnlockLocalAlertAudio } = vi.hoisted(
  () => ({
    mockPlayAlertOutput: vi.fn().mockResolvedValue(undefined),
    mockStopLocalAlertOutput: vi.fn(),
    mockUnlockLocalAlertAudio: vi.fn().mockResolvedValue(undefined),
  }),
);

vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn().mockResolvedValue(null),
    setItem: vi.fn().mockResolvedValue(undefined),
    removeItem: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('../services/haptics', () => ({
  playAlertOutput: mockPlayAlertOutput,
  stopLocalAlertOutput: mockStopLocalAlertOutput,
  unlockLocalAlertAudio: mockUnlockLocalAlertAudio,
}));

vi.mock('../services/supabase', () => ({
  createLiveCliPairingCode: vi.fn(),
  ensureCloudProfile: vi.fn(),
  fetchCloudSnapshot: vi.fn(),
  getSupabaseClient: vi.fn(() => null),
  recoveryPage: false,
  insertLogInCloud: vi.fn(),
  isSupabaseConfigured: vi.fn(() => false),
  recordSessionStartInCloud: vi.fn(),
  revokeCliHostToken: vi.fn(),
  sendCloudTestJobEvent: vi.fn(),
  subscribeToAstewristRealtime: vi.fn(() => () => undefined),
}));

import { getSupabaseClient, subscribeToAstewristRealtime } from '../services/supabase';
import { useAstewristStore, selectTopAlert, pendingSessionEnd } from './useAstewristStore';
import { getAlertOutputCopy } from '../services/alertOutput';

const BASE_DEEP_WORK: SessionConfig = {
  mode: 'deep_work',
  title: 'COSC 90 Focus',
  durationMinutes: 25,
  eyeBreakIntervalMin: 20,
  hydrationIntervalMin: 45,
  silentOnly: true,
  leadStage1Min: 10,
  leadStage2Min: 5,
  leadStage3Min: 1,
};

const BASE_EXAM: SessionConfig = {
  mode: 'lab_exam',
  title: 'Algorithms Quiz',
  durationMinutes: 60,
  eyeBreakIntervalMin: 20,
  hydrationIntervalMin: 45,
  silentOnly: true,
  leadStage1Min: 10,
  leadStage2Min: 5,
  leadStage3Min: 1,
};

describe('useAstewristStore session guards, performance & effective alert routing', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-22T10:00:00Z'));
    mockPlayAlertOutput.mockClear();
    mockStopLocalAlertOutput.mockClear();
    mockUnlockLocalAlertAudio.mockClear();
    // Reset store to initial state cleanly before every test.
    useAstewristStore.setState(useAstewristStore.getInitialState(), true);
    useAstewristStore.getState().endSession();
    useAstewristStore.setState({ activityLogs: [], lastToastMessage: null, vibrationStatus: null });
    vi.stubGlobal('navigator', { vibrate: vi.fn(() => true) });
    vi.stubGlobal('document', { hidden: false });
  });

  afterEach(() => {
    useAstewristStore.getState().endSession();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('consumes only the latest draft and opens clean mode shortcuts', () => {
    const get = useAstewristStore.getState;
    const draft = { title: 'Algorithms', durationMinutes: 25 };
    get().prepareSession('deep_work', draft);
    const { revision } = get().sessionPreset;
    expect(get().sessionPreset.draft).toEqual(draft);
    get().prepareSession('deep_work', { ...draft, durationMinutes: 90 });
    get().consumeSessionDraft(revision);
    expect(get().sessionPreset.draft?.durationMinutes).toBe(90);
    get().consumeSessionDraft(revision + 1);
    expect(get().sessionPreset.draft).toBeUndefined();
    for (const mode of [
      'deep_work',
      'lab_exam',
      'hackathon_overnight',
      'build_ml_watch',
    ] as const) {
      get().prepareSession('deep_work', draft);
      get().prepareSession(mode);
      expect(get().sessionPreset).toMatchObject({ mode, draft: undefined });
    }
  });

  it('keeps completion read-only and acknowledges only the final alert for this run', () => {
    const get = useAstewristStore.getState;
    const id = get().startSession(BASE_DEEP_WORK);
    vi.advanceTimersByTime(25 * 60_000);
    get().tick();
    const final = pendingSessionEnd(get(), id)!;
    expect(final).toBeTruthy();
    const engine = get().alertEngine;
    const end = engine.alerts.find((alert) => alert.id === final)!;
    useAstewristStore.setState({
      alertEngine: {
        ...engine,
        alerts: [
          { ...end, id: 'job', sourceType: 'job' },
          { ...end, id: 'previous', sourceId: 'previous-end' },
          { ...end, status: 'escalated_phone' },
        ],
      },
    });
    get().endSession();
    get().tick();
    expect(get().session.status).toBe('completed');
    expect(get().activityLogs.filter((log) => log.title.startsWith('Completed '))).toHaveLength(1);
    expect(get().activityLogs.some((log) => log.title.startsWith('Ended '))).toBe(false);
    expect(pendingSessionEnd(get(), id)).toBe(final);
    const unrelated = get().alertEngine.alerts.slice(0, 2);
    get().confirmAlertById(final, 'phone_ui');
    expect(pendingSessionEnd(get(), id)).toBeUndefined();
    expect(get().alertEngine.alerts.slice(0, 2)).toEqual(unrelated);
  });

  it('recognizes external acknowledgement and never targets an older run', () => {
    const get = useAstewristStore.getState;
    const id = get().startSession(BASE_EXAM);
    vi.advanceTimersByTime(60 * 60_000);
    get().tick();
    const final = pendingSessionEnd(get(), id)!;
    expect(final).toBeTruthy();
    get().confirmAlertById(final, 'wristband_tap');
    expect(pendingSessionEnd(get(), id)).toBeUndefined();
    const fresh = get().startSession(BASE_DEEP_WORK);
    expect(pendingSessionEnd(get(), fresh)).toBeUndefined();
    expect(pendingSessionEnd(get(), id)).toBeUndefined();
  });

  it('prevents duplicate starts and duplicate logs on rapid double-taps (<600ms)', () => {
    const firstId = useAstewristStore.getState().startSession(BASE_DEEP_WORK);
    const logsAfterFirst = useAstewristStore.getState().activityLogs.length;

    vi.advanceTimersByTime(250);
    const secondId = useAstewristStore.getState().startSession(BASE_DEEP_WORK);

    expect(secondId).toBe(firstId);
    expect(useAstewristStore.getState().session.id).toBe(firstId);
    expect(useAstewristStore.getState().activityLogs.length).toBe(logsAfterFirst);
  });

  it('endAndStartSession cleanly ends the prior active session before starting the new one', () => {
    const firstId = useAstewristStore.getState().startSession(BASE_DEEP_WORK);
    vi.advanceTimersByTime(10_000);
    useAstewristStore.getState().tick();

    const transitions: Array<{ prevId: string | null; prevStatus: string; nextStatus: string }> =
      [];
    const unsub = useAstewristStore.subscribe((next, prev) => {
      if (next.session !== prev.session) {
        transitions.push({
          prevId: prev.session.id,
          prevStatus: prev.session.status,
          nextStatus: next.session.status,
        });
      }
    });

    // Even when replacing with an identical config within <600ms, endAndStartSession succeeds.
    const nextId = useAstewristStore.getState().endAndStartSession(BASE_DEEP_WORK);
    unsub();

    expect(nextId).not.toBe(firstId);
    expect(useAstewristStore.getState().session.id).toBe(nextId);
    expect(useAstewristStore.getState().session.status).toBe('active');
    // Verifies JournalProvider observes the clean ended_early transition on the previous session.
    expect(
      transitions.some(
        (t) => t.prevId === firstId && t.prevStatus === 'active' && t.nextStatus === 'ended_early',
      ),
    ).toBe(true);
    // Verifies early-end log entry was recorded alongside the new session start.
    expect(
      useAstewristStore
        .getState()
        .activityLogs.some((entry) => entry.title === `Ended ${BASE_DEEP_WORK.title}`),
    ).toBe(true);
  });

  it('publishes no store updates between alert stages and plays the next stage once', () => {
    const get = useAstewristStore.getState;
    get().setAlertOutputMode('phone_vibrate');
    get().tick();
    get().demoAdvanceEscalation();
    expect(selectTopAlert(get())?.stage).toBe(1);
    mockPlayAlertOutput.mockClear();
    const listener = vi.fn();
    const off = useAstewristStore.subscribe(listener);
    try {
      for (let i = 0; i < 29; i++) {
        vi.advanceTimersByTime(1000);
        get().tick();
      }
      expect(listener).not.toHaveBeenCalled();
      expect(mockPlayAlertOutput).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1000);
      get().tick();
      get().tick();
      expect(selectTopAlert(get())?.stage).toBe(2);
      expect(mockPlayAlertOutput).toHaveBeenCalledTimes(1);
    } finally {
      off();
    }
  });

  it('keeps safetyNet reference stable across unchanged ticks', () => {
    useAstewristStore.getState().setAlertOutputMode('phone_vibrate');
    useAstewristStore.getState().tick();
    const initialSafetyNet = useAstewristStore.getState().safetyNet;

    let safetyNetChanges = 0;
    const unsub = useAstewristStore.subscribe((next, prev) => {
      if (next.safetyNet !== prev.safetyNet) {
        safetyNetChanges += 1;
      }
    });

    for (let i = 0; i < 10; i++) {
      vi.advanceTimersByTime(1000);
      useAstewristStore.getState().tick();
    }
    unsub();

    expect(useAstewristStore.getState().safetyNet).toBe(initialSafetyNet);
    expect(safetyNetChanges).toBe(0);
  });

  it('never routes audio playback for lab_exam when Earbuds Chime is selected', async () => {
    useAstewristStore.getState().setAlertOutputMode('earbuds_tone');
    useAstewristStore.getState().startSession(BASE_EXAM);
    mockPlayAlertOutput.mockClear();
    mockStopLocalAlertOutput.mockClear();

    // Case 1: Web vibration supported -> silent phone_vibrate only (never earbuds_tone / phone_and_earbuds).
    useAstewristStore.getState().demoAdvanceEscalation();
    expect(mockPlayAlertOutput).toHaveBeenCalled();
    for (const call of mockPlayAlertOutput.mock.calls) {
      expect(call[0].outputMode).toBe('phone_vibrate');
      expect(call[0].outputMode).not.toBe('earbuds_tone');
      expect(call[0].outputMode).not.toBe('phone_and_earbuds');
    }

    // Preview during active lab_exam also stays silent (phone_vibrate only).
    mockPlayAlertOutput.mockClear();
    await useAstewristStore.getState().previewPattern('TIMER_JOB_WAKEUP', 2);
    expect(mockPlayAlertOutput).toHaveBeenCalledTimes(1);
    expect(mockPlayAlertOutput.mock.calls[0][0].outputMode).toBe('phone_vibrate');

    // Case 2: Browser without vibration support -> visual_only (stops audio/vibration, never plays audio).
    vi.stubGlobal('navigator', {});
    mockPlayAlertOutput.mockClear();
    mockStopLocalAlertOutput.mockClear();

    useAstewristStore.getState().demoAdvanceEscalation();
    expect(mockPlayAlertOutput).not.toHaveBeenCalled();
    expect(mockStopLocalAlertOutput).toHaveBeenCalled();
    expect(useAstewristStore.getState().localPlayback).toBeNull();

    await useAstewristStore.getState().previewPattern('TIMER_JOB_WAKEUP', 2);
    expect(mockPlayAlertOutput).not.toHaveBeenCalled();
  });

  it('persists welcomePreviewMinutes without starting a tracked session', () => {
    useAstewristStore.getState().setWelcomePreviewMinutes(50);
    expect(useAstewristStore.getState().welcomePreviewMinutes).toBe(50);
    expect(useAstewristStore.getState().session.id).toBeNull();
    expect(useAstewristStore.getState().session.status).toBe('idle');
  });

  it('produces honest alert output copy for lab_exam + earbuds_tone across web states', () => {
    const visibleWeb = getAlertOutputCopy(
      {
        selectedOutput: 'earbuds_tone',
        sessionMode: 'lab_exam',
        silentOnly: true,
        bandConnection: 'disconnected',
        phoneFallbackEnabled: true,
        platform: 'web',
        webVibrationSupported: true,
        webTabHidden: false,
      },
      'en',
    );
    expect(visibleWeb.resolved.effectiveChannel).toBe('phone_vibrate');
    expect(visibleWeb.resolved.willPlayAudio).toBe(false);
    expect(visibleWeb.shortLabel).toBe('Exam timer · phone vibration only');
    expect(visibleWeb.escalationHeading.toLowerCase()).toContain('vibration');
    expect(visibleWeb.escalationHeading.toLowerCase()).not.toContain('earbud');
    expect(visibleWeb.warningText).toBe('Keep this tab visible for web vibration.');

    const hiddenTab = getAlertOutputCopy(
      {
        selectedOutput: 'earbuds_tone',
        sessionMode: 'lab_exam',
        silentOnly: true,
        bandConnection: 'disconnected',
        phoneFallbackEnabled: true,
        platform: 'web',
        webVibrationSupported: true,
        webTabHidden: true,
      },
      'en',
    );
    expect(hiddenTab.warningText).toContain('tab is hidden');

    const noVibrateWeb = getAlertOutputCopy(
      {
        selectedOutput: 'earbuds_tone',
        sessionMode: 'lab_exam',
        silentOnly: true,
        bandConnection: 'disconnected',
        phoneFallbackEnabled: true,
        platform: 'web',
        webVibrationSupported: false,
        webTabHidden: false,
      },
      'en',
    );
    expect(noVibrateWeb.resolved.effectiveChannel).toBe('visual_only');
    expect(noVibrateWeb.shortLabel).toBe('Exam timer · on-screen visual alerts only');
    expect(noVibrateWeb.warningText).toContain('unavailable');
  });
});

it('escalates and acknowledges a session through a transport tap', async () => {
  vi.useFakeTimers();
  const get = useAstewristStore.getState;
  const off = get().initializeTransportListeners();
  try {
    const connecting = get().transport.connectBand(get().band.id);
    await vi.advanceTimersByTimeAsync(450);
    await connecting;
    get().startSession(BASE_EXAM);
    get().demoAdvanceEscalation();
    get().demoAdvanceEscalation();
    expect(selectTopAlert(get())?.stage).toBe(2);
    get().simulateWristbandTap();
    expect(selectTopAlert(get())).toBeNull();
    expect(get().lastToastMessage).toContain('Wristband tap');
  } finally {
    off();
    vi.useRealTimers();
    await get().signOutCloud();
  }
});
it('clears guest data before account attachment and resets listeners, sessions and pairing on logout', async () => {
  const get = useAstewristStore.getState;
  let signedIn!: () => void;
  const unsubscribe = vi.fn();
  vi.mocked(subscribeToAstewristRealtime).mockReturnValueOnce(unsubscribe);
  vi.mocked(getSupabaseClient).mockReturnValue({
    auth: {
      onAuthStateChange: (fn: Function) => {
        signedIn = () =>
          fn('SIGNED_IN', {
            user: { id: 'new', email: 'test@cvsu.edu.ph', email_confirmed_at: 'ok' },
          });
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
      signOut: async () => ({ error: null }),
    },
  } as unknown as ReturnType<typeof getSupabaseClient>);
  const off = get().initCloudAuth();
  try {
    get().continueAsGuest();
    get().startSession(BASE_EXAM);
    expect(get().guestMode).toBe(true);
    signedIn();
    await vi.waitFor(() => expect(get().cloudStatus).toBe('connected'));
    expect(get().guestMode).toBe(false);
    expect(get().session.id).toBeNull();
    expect(get().activityLogs).toEqual([]);
    get().startSession(BASE_EXAM);
    await get().signOutCloud();
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(get().cloudUserId).toBeNull();
    expect(get().session.id).toBeNull();
    expect(get().cliCodeIsLive).toBe(false);
    expect(get().activityLogs).toEqual([]);
  } finally {
    off();
    vi.mocked(getSupabaseClient).mockReturnValue(null);
  }
});

describe('navigation tutorial persistence', () => {
  const get = useAstewristStore.getState;
  const storage = new Map<string, string>();
  let attach: (id: string) => void;
  let dispose: () => void;

  beforeEach(() => {
    storage.clear();
    useAstewristStore.setState(useAstewristStore.getInitialState(), true);
    vi.mocked(AsyncStorage.getItem).mockImplementation(async (key) => storage.get(key) ?? null);
    vi.mocked(AsyncStorage.setItem).mockImplementation(async (key, value) => { storage.set(key, value); });
    vi.mocked(AsyncStorage.removeItem).mockImplementation(async (key) => { storage.delete(key); });
    vi.mocked(getSupabaseClient).mockReturnValue({
      auth: {
        onAuthStateChange: (fn: Function) => {
          attach = (id) => fn('SIGNED_IN', {
            user: { id, email: 'test@cvsu.edu.ph', email_confirmed_at: 'ok' },
          });
          return { data: { subscription: { unsubscribe: vi.fn() } } };
        },
        signOut: async () => ({ error: null }),
      },
    } as unknown as ReturnType<typeof getSupabaseClient>);
    dispose = get().initCloudAuth();
  });

  afterEach(() => {
    dispose();
    vi.mocked(getSupabaseClient).mockReturnValue(null);
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(null);
    vi.mocked(AsyncStorage.setItem).mockResolvedValue(undefined);
    vi.mocked(AsyncStorage.removeItem).mockResolvedValue(undefined);
    useAstewristStore.setState(useAstewristStore.getInitialState(), true);
  });

  async function signIn(id: string) {
    attach(id);
    await vi.waitFor(() => expect(get().cloudUserId).toBe(id));
  }

  it('keeps an interrupted tour pending across login, independently of setup and other accounts', async () => {
    await signIn('first');
    expect(get().hasCompletedOnboarding).toBe(false);
    get().completeOnboarding();
    expect(get().navigationTourPending).toBe(true);
    await get().signOutCloud();
    await signIn('first');
    expect(get().hasCompletedOnboarding).toBe(true);
    expect(get().navigationTourPending).toBe(true);
    get().finishNavigationTour('completed');
    await signIn('second');
    expect(get().navigationTourPending).toBe(true);
    get().completeOnboarding({ skipTour: true });
    expect(get().navigationTourPending).toBe(false);
    await signIn('first');
    expect(get().navigationTourPending).toBe(false);
    await signIn('second');
    expect(get().navigationTourPending).toBe(false);
  });

  it('does not prompt students who were onboarded before the tutorial existed', async () => {
    storage.set('pabantay:onboarding:legacy', '1');
    await signIn('legacy');
    expect(get().navigationTourPending).toBe(false);
    get().resetOnboarding();
    get().completeOnboarding();
    expect(get().navigationTourPending).toBe(false);
  });

  it('remembers guest Skip without suppressing the first student tutorial', async () => {
    get().continueAsGuest();
    await vi.waitFor(() => expect(get().navigationTourPending).toBe(true));
    get().finishNavigationTour('skipped');
    await get().signOutCloud();
    get().continueAsGuest();
    await Promise.resolve();
    expect(get().navigationTourPending).toBe(false);
    await signIn('first');
    expect(get().navigationTourPending).toBe(true);
  });
});
