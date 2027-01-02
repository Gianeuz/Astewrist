import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { createStore, useStore } from 'zustand';
import {
  compactSeatmateMemory,
  type SeatmateCard,
  type SeatmateChatMessage,
  type SeatmateMemoryNote,
  type SeatmateModel,
  type SeatmatePreferences,
  type SeatmateSource,
  type SeatmateTone,
} from '@astewrist/core';
import type {
  SeatmateErrorCode,
  SeatmateProgressSnapshot,
  SeatmateQuizEvent,
  SeatmateSessionEvent,
} from '../../../../supabase/functions/_shared/ai-seatmate';
import { isCvsuEmail } from '../services/account';
import {
  requestSeatmateCard,
  requestSeatmateChat,
  resolveActiveSeatmateSource,
  testByokGeminiKey,
} from '../services/aiSeatmateClient';
import {
  buildSeatmateCheckInFingerprint,
  buildSeatmateProgressSnapshot,
} from '../services/aiSeatmateSnapshot';
import {
  SEATMATE_MAX_CHAT,
  SEATMATE_MAX_MEMORY,
  capSeatmateReactions,
  clearSeatmateByokKey,
  clearSeatmateHistory,
  clearSeatmateSessionByokKey,
  emptySeatmateState,
  loadSeatmateState,
  saveSeatmateByokKey,
  saveSeatmateState,
  type CachedSeatmateCheckIn,
  type CachedSeatmateReaction,
  type SeatmateStoredState,
} from '../services/aiSeatmateStorage';
import { useReviewerAccess } from '../reviewer/ReviewerAccess';
import { useAstewristStore } from '../store/useAstewristStore';
import { day } from './journalCore';
import { useJournalSelector } from './Journal';

interface SeatmateInternalState extends SeatmateStoredState {
  hydrated: boolean;
  byokKey: string | null;
  checkInLoading: boolean;
  reactionLoading: Record<string, boolean>;
  chatSending: boolean;
  lastChatFallbackReason?: SeatmateErrorCode;
  lastChatQuotaWindow?: 'minute' | 'day';
}

function createSeatmateStore() {
  return createStore<SeatmateInternalState>(() => ({
    ...emptySeatmateState(),
    hydrated: false,
    byokKey: null,
    checkInLoading: false,
    reactionLoading: {},
    chatSending: false,
  }));
}

function readActiveElapsedMin(): number {
  const session = useAstewristStore.getState().session;
  if (
    session.status === 'active' ||
    session.status === 'paused' ||
    session.status === 'alerting'
  ) {
    return Math.max(0, Math.floor(session.elapsedSec / 60));
  }
  return 0;
}

function computeClockSignature(now: number, trackRetryWindow: boolean): string {
  const d = new Date(now);
  const hour = d.getHours();
  const period = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  const retryBucket = trackRetryWindow ? Math.floor(now / 300_000) : 0;
  return `${day(now)}:${period}:${retryBucket}`;
}

interface SeatmateCoreContextValue {
  store: ReturnType<typeof createSeatmateStore>;
  uid: string | null;
  guestMode: boolean;
  canUseServer: boolean;
  updatePrefs: (patch: Partial<SeatmatePreferences>, opts?: { debouncePersist?: boolean }) => void;
  flushPrefs: () => void;
  setByokModel: (model: SeatmateModel) => void;
  setByokSessionOnly: (sessionOnly: boolean) => Promise<void>;
  testAndSaveByokKey: (
    rawKey: string,
  ) => Promise<{ ok: true } | { ok: false; code: SeatmateErrorCode }>;
  clearByokKey: () => Promise<void>;
  clearHistory: () => Promise<void>;
  clearChat: () => void;
  clearMemory: () => void;
  ensureCheckIn: (force?: boolean) => Promise<void>;
  generateReaction: (
    cacheKey: string,
    kind: 'session_reaction' | 'quiz_reaction',
    event: SeatmateSessionEvent | SeatmateQuizEvent,
    force?: boolean,
  ) => Promise<void>;
  sendMessage: (rawText: string) => Promise<void>;
}

interface SeatmateProgressContextValue {
  snapshot: SeatmateProgressSnapshot;
  fingerprint: string;
  reviewerLoading: boolean;
}

const SeatmateCoreContext = createContext<SeatmateCoreContextValue | null>(null);
const SeatmateProgressContext = createContext<SeatmateProgressContextValue | null>(null);

function useSeatmateCoreContext(): SeatmateCoreContextValue {
  const ctx = useContext(SeatmateCoreContext);
  if (!ctx) {
    throw new Error('Seatmate hooks must be used within SeatmateProvider');
  }
  return ctx;
}

function useSeatmateProgressContext(): SeatmateProgressContextValue {
  const ctx = useContext(SeatmateProgressContext);
  if (!ctx) {
    throw new Error('Seatmate hooks must be used within SeatmateProvider');
  }
  return ctx;
}

export function SeatmateProvider({
  uid,
  guestMode,
  children,
}: React.PropsWithChildren<{ uid: string | null; guestMode: boolean }>) {
  const store = useMemo(createSeatmateStore, [uid, guestMode]);
  const revisionRef = useRef(0);
  const checkInSeqRef = useRef(0);
  const checkInAbortRef = useRef<AbortController | null>(null);
  const inFlightCheckInRef = useRef<string | null>(null);
  const inFlightReactionsRef = useRef<Set<string>>(new Set());
  const reactionEpochRef = useRef(0);
  const reactionAbortsRef = useRef<Map<string, AbortController>>(new Map());
  const chatEpochRef = useRef(0);
  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const locale = useAstewristStore((s) => s.locale);
  const cloudEmail = useAstewristStore((s) => s.cloudEmail);
  const cloudConfigured = useAstewristStore((s) => s.cloudConfigured);

  const { status: reviewerStatus } = useReviewerAccess();
  const reviewerApproved = reviewerStatus === 'approved';
  const reviewerLoading = Boolean(uid && !guestMode && reviewerStatus === 'loading');

  const goal = useJournalSelector((j) => j.goal);
  const marks = useJournalSelector((j) => j.marks);
  const days = useJournalSelector((j) => j.days);
  const runs = useJournalSelector((j) => j.runs);
  const results = useJournalSelector((j) => j.results);
  const deadlines = useJournalSelector((j) => j.deadlines);
  const tasks = useJournalSelector((j) => j.tasks);
  const custom = useJournalSelector((j) => j.custom);

  const hasWaitingMissed = useMemo(
    () => Object.values(marks).some((m) => m.last === false && m.due > Date.now()),
    [marks],
  );

  // Coarse clock: checks every 60s, only updates state on date/time-of-day rollover
  // or 5-min retry buckets when missed cards are waiting (zero 1s timer subscriptions).
  const [clockState, setClockState] = useState(() => {
    const now = Date.now();
    return { now, sig: computeClockSignature(now, false) };
  });

  useEffect(() => {
    const syncClock = () => {
      const now = Date.now();
      const sig = computeClockSignature(now, hasWaitingMissed);
      setClockState((prev) => (prev.sig === sig ? prev : { now, sig }));
    };
    syncClock();
    const timer = setInterval(syncClock, 60_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncClock();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [hasWaitingMissed]);

  const canUseServer = Boolean(
    uid && !guestMode && cloudConfigured && isCvsuEmail(cloudEmail),
  );

  const prefs = useStore(store, (s) => s.prefs);

  // Base snapshot uses logged journal progress only so active focus timers never
  // cause minute-by-minute re-renders or burn background API quota mid-session.
  const snapshot = useMemo(
    () =>
      buildSeatmateProgressSnapshot({
        journal: { goal, marks, days, runs, results, deadlines, tasks, custom },
        reviewerApproved,
        activeElapsedMin: 0,
        now: clockState.now,
      }),
    [goal, marks, days, runs, results, deadlines, tasks, custom, reviewerApproved, clockState.now],
  );

  const fingerprint = useMemo(
    () =>
      buildSeatmateCheckInFingerprint({
        snapshot,
        locale,
        tone: prefs.tone,
        nickname: prefs.nickname,
        studyGoal: prefs.studyGoal,
        quizResultCount: results.length,
      }),
    [snapshot, locale, prefs.tone, prefs.nickname, prefs.studyGoal, results.length],
  );

  const isCurrentAccount = useCallback(
    (startedRev: number) => {
      const s = useAstewristStore.getState();
      return (
        revisionRef.current === startedRev &&
        s.cloudUserId === uid &&
        s.guestMode === guestMode
      );
    },
    [uid, guestMode],
  );

  const extractStored = useCallback(
    (s: SeatmateInternalState): SeatmateStoredState => ({
      prefs: s.prefs,
      checkIn: s.checkIn,
      reactions: s.reactions,
      memory: s.memory,
      chat: s.chat,
    }),
    [],
  );

  const cancelPendingPersist = useCallback(() => {
    if (persistTimerRef.current !== null) {
      clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
  }, []);

  const abortAllReactions = useCallback(() => {
    reactionEpochRef.current += 1;
    for (const controller of reactionAbortsRef.current.values()) {
      controller.abort();
    }
    reactionAbortsRef.current.clear();
    inFlightReactionsRef.current.clear();
  }, []);

  const persist = useCallback(
    (next: SeatmateStoredState) => {
      cancelPendingPersist();
      void saveSeatmateState(uid, guestMode, next);
    },
    [uid, guestMode, cancelPendingPersist],
  );

  const schedulePersist = useCallback(() => {
    if (!uid || guestMode) return;
    cancelPendingPersist();
    const startedRev = revisionRef.current;
    persistTimerRef.current = setTimeout(() => {
      persistTimerRef.current = null;
      if (!isCurrentAccount(startedRev)) return;
      void saveSeatmateState(uid, guestMode, extractStored(store.getState()));
    }, 350);
  }, [uid, guestMode, cancelPendingPersist, isCurrentAccount, extractStored, store]);

  const flushPrefs = useCallback(() => {
    if (persistTimerRef.current === null) return;
    cancelPendingPersist();
    if (!uid || guestMode) return;
    if (!store.getState().hydrated || !isCurrentAccount(revisionRef.current)) return;
    void saveSeatmateState(uid, guestMode, extractStored(store.getState()));
  }, [uid, guestMode, cancelPendingPersist, isCurrentAccount, extractStored, store]);

  // Immediately clear web session-only BYOK key and cancel pending work on sign-out / account switch.
  useEffect(() => {
    if (!uid || guestMode) return;
    return useAstewristStore.subscribe((s) => {
      if (s.cloudUserId !== uid || s.guestMode) {
        revisionRef.current += 1;
        checkInSeqRef.current += 1;
        checkInAbortRef.current?.abort();
        checkInAbortRef.current = null;
        inFlightCheckInRef.current = null;
        abortAllReactions();
        chatEpochRef.current += 1;
        cancelPendingPersist();
        clearSeatmateSessionByokKey(uid);
        store.setState({
          byokKey: null,
          checkInLoading: false,
          reactionLoading: {},
          chatSending: false,
        });
      }
    });
  }, [uid, guestMode, store, abortAllReactions, cancelPendingPersist]);

  useEffect(() => {
    revisionRef.current += 1;
    const startedRev = revisionRef.current;
    checkInSeqRef.current += 1;
    checkInAbortRef.current?.abort();
    checkInAbortRef.current = null;
    inFlightCheckInRef.current = null;
    abortAllReactions();
    chatEpochRef.current += 1;
    cancelPendingPersist();

    if (!uid || guestMode) {
      store.setState({
        ...emptySeatmateState(),
        prefs: {
          ...emptySeatmateState().prefs,
          byokSessionOnly: true,
        },
        hydrated: true,
        byokKey: null,
        checkInLoading: false,
        reactionLoading: {},
        chatSending: false,
      });
      return () => {
        revisionRef.current += 1;
        checkInAbortRef.current?.abort();
        checkInAbortRef.current = null;
        abortAllReactions();
        cancelPendingPersist();
      };
    }

    store.setState({ hydrated: false });
    void loadSeatmateState(uid, guestMode).then(({ state, byokKey }) => {
      if (!isCurrentAccount(startedRev)) return;
      store.setState({
        ...state,
        hydrated: true,
        byokKey,
        checkInLoading: false,
        reactionLoading: {},
        chatSending: false,
      });
    });

    return () => {
      if (persistTimerRef.current !== null && isCurrentAccount(startedRev)) {
        clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
        void saveSeatmateState(uid, guestMode, extractStored(store.getState()));
      } else {
        cancelPendingPersist();
      }
      revisionRef.current += 1;
      checkInAbortRef.current?.abort();
      checkInAbortRef.current = null;
      abortAllReactions();
    };
  }, [uid, guestMode, store, isCurrentAccount, abortAllReactions, cancelPendingPersist, extractStored]);

  const journalSliceRef = useRef({ goal, marks, days, runs, results, deadlines, tasks, custom });
  journalSliceRef.current = { goal, marks, days, runs, results, deadlines, tasks, custom };
  const reviewerApprovedRef = useRef(reviewerApproved);
  reviewerApprovedRef.current = reviewerApproved;
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const fingerprintRef = useRef(fingerprint);
  fingerprintRef.current = fingerprint;
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const canUseServerRef = useRef(canUseServer);
  canUseServerRef.current = canUseServer;

  const buildLiveSnapshot = useCallback((): SeatmateProgressSnapshot => {
    const activeMin = readActiveElapsedMin();
    if (activeMin <= 0) return snapshotRef.current;
    return buildSeatmateProgressSnapshot({
      journal: journalSliceRef.current,
      reviewerApproved: reviewerApprovedRef.current,
      activeElapsedMin: activeMin,
      now: Date.now(),
    });
  }, []);

  const updatePrefs = useCallback(
    (patch: Partial<SeatmatePreferences>, opts?: { debouncePersist?: boolean }) => {
      const prev = store.getState().prefs;
      const nextPrefs: SeatmatePreferences = {
        ...prev,
        ...patch,
        ...(guestMode ? { byokSessionOnly: true } : {}),
      };
      if (patch.enabled === false) {
        checkInSeqRef.current += 1;
        checkInAbortRef.current?.abort();
        checkInAbortRef.current = null;
        inFlightCheckInRef.current = null;
        abortAllReactions();
        chatEpochRef.current += 1;
        store.setState({
          prefs: nextPrefs,
          checkInLoading: false,
          reactionLoading: {},
          chatSending: false,
        });
      } else {
        store.setState({ prefs: nextPrefs });
      }
      if (opts?.debouncePersist) {
        schedulePersist();
      } else {
        persist({ ...extractStored(store.getState()), prefs: nextPrefs });
      }
    },
    [store, guestMode, abortAllReactions, persist, schedulePersist, extractStored],
  );

  const setByokModelAction = useCallback(
    (byokModel: SeatmateModel) => {
      const current = store.getState();
      if (current.prefs.byokModel === byokModel) return;
      const nextPrefs: SeatmatePreferences = { ...current.prefs, byokModel };
      const shouldResetCheckIn = Boolean(current.byokKey);
      if (shouldResetCheckIn) {
        checkInSeqRef.current += 1;
        checkInAbortRef.current?.abort();
        checkInAbortRef.current = null;
        inFlightCheckInRef.current = null;
      }
      store.setState({
        prefs: nextPrefs,
        ...(shouldResetCheckIn ? { checkIn: null, checkInLoading: false } : {}),
      });
      persist({
        ...extractStored(store.getState()),
        prefs: nextPrefs,
        ...(shouldResetCheckIn ? { checkIn: null } : {}),
      });
    },
    [store, persist, extractStored],
  );

  const setByokSessionOnly = useCallback(
    async (sessionOnly: boolean) => {
      const effective = guestMode ? true : sessionOnly;
      const current = store.getState();
      const nextPrefs: SeatmatePreferences = { ...current.prefs, byokSessionOnly: effective };
      store.setState({ prefs: nextPrefs });
      persist({ ...extractStored(store.getState()), prefs: nextPrefs });
      if (current.byokKey) {
        await saveSeatmateByokKey(uid, guestMode, current.byokKey, effective);
      } else if (effective) {
        await clearSeatmateByokKey(uid);
      }
    },
    [store, uid, guestMode, persist, extractStored],
  );

  const testAndSaveByokKey = useCallback(
    async (rawKey: string) => {
      const startedRev = revisionRef.current;
      const trimmed = rawKey.trim();
      const model = store.getState().prefs.byokModel;
      const check = await testByokGeminiKey(trimmed, model);
      if (!isCurrentAccount(startedRev)) {
        return { ok: false as const, code: 'unauthorized' as const };
      }
      if (!check.ok) return check;

      const sessionOnly = guestMode ? true : store.getState().prefs.byokSessionOnly;
      await saveSeatmateByokKey(uid, guestMode, trimmed, sessionOnly);
      if (!isCurrentAccount(startedRev)) {
        return { ok: false as const, code: 'unauthorized' as const };
      }
      // Clear cached check-in so Home/Brief immediately refreshes with the newly verified key.
      checkInSeqRef.current += 1;
      checkInAbortRef.current?.abort();
      checkInAbortRef.current = null;
      inFlightCheckInRef.current = null;
      store.setState({ byokKey: trimmed, checkIn: null, checkInLoading: false });
      persist({ ...extractStored(store.getState()), checkIn: null });
      return { ok: true as const };
    },
    [store, uid, guestMode, isCurrentAccount, persist, extractStored],
  );

  const clearByokKeyAction = useCallback(async () => {
    const startedRev = revisionRef.current;
    await clearSeatmateByokKey(uid);
    if (!isCurrentAccount(startedRev)) return;
    checkInSeqRef.current += 1;
    checkInAbortRef.current?.abort();
    checkInAbortRef.current = null;
    inFlightCheckInRef.current = null;
    store.setState({ byokKey: null, checkIn: null, checkInLoading: false });
    persist({ ...extractStored(store.getState()), checkIn: null });
  }, [store, uid, isCurrentAccount, persist, extractStored]);

  const clearHistoryAction = useCallback(async () => {
    const startedRev = revisionRef.current;
    chatEpochRef.current += 1;
    checkInSeqRef.current += 1;
    checkInAbortRef.current?.abort();
    checkInAbortRef.current = null;
    inFlightCheckInRef.current = null;
    abortAllReactions();
    cancelPendingPersist();
    store.setState({
      checkInLoading: false,
      reactionLoading: {},
      chatSending: false,
    });
    const cleared = await clearSeatmateHistory(uid, guestMode, store.getState().prefs);
    if (!isCurrentAccount(startedRev)) return;
    store.setState({
      ...cleared,
      checkInLoading: false,
      reactionLoading: {},
      chatSending: false,
      lastChatFallbackReason: undefined,
      lastChatQuotaWindow: undefined,
    });
  }, [store, uid, guestMode, isCurrentAccount, abortAllReactions, cancelPendingPersist]);

  const clearChat = useCallback(() => {
    chatEpochRef.current += 1;
    store.setState({
      chat: [],
      chatSending: false,
      lastChatFallbackReason: undefined,
      lastChatQuotaWindow: undefined,
    });
    persist({ ...extractStored(store.getState()), chat: [] });
  }, [store, persist, extractStored]);

  const clearMemory = useCallback(() => {
    store.setState({ memory: [] });
    persist({ ...extractStored(store.getState()), memory: [] });
  }, [store, persist, extractStored]);

  const ensureCheckIn = useCallback(
    async (force = false) => {
      const state = store.getState();
      if (!state.hydrated || !state.prefs.enabled) return;

      const targetFp = fingerprintRef.current;
      if (!force && state.checkIn?.fingerprint === targetFp) return;
      if (!force && inFlightCheckInRef.current === targetFp) return;

      // Cancel any superseded check-in request so out-of-order responses can never overwrite.
      checkInAbortRef.current?.abort();
      const abortController = new AbortController();
      checkInAbortRef.current = abortController;

      const startedRev = revisionRef.current;
      const seq = ++checkInSeqRef.current;
      inFlightCheckInRef.current = targetFp;
      store.setState({ checkInLoading: true });

      try {
        const latest = store.getState();
        const requestTone = latest.prefs.tone;
        const res = await requestSeatmateCard(
          {
            kind: 'checkin',
            tone: requestTone,
            locale: localeRef.current,
            nickname: latest.prefs.nickname || undefined,
            studyGoal: latest.prefs.studyGoal || undefined,
            snapshot: force ? buildLiveSnapshot() : snapshotRef.current,
            memoryNotes: latest.memory.map((m) => m.text),
          },
          {
            byokKey: latest.byokKey,
            byokModel: latest.prefs.byokModel,
            canUseServer: canUseServerRef.current,
            signal: abortController.signal,
          },
        );
        if (!isCurrentAccount(startedRev) || checkInSeqRef.current !== seq) return;

        const nowMs = Date.now();
        const nextCheckIn: CachedSeatmateCheckIn = {
          fingerprint: targetFp,
          card: res.card,
          source: res.source,
          tone: requestTone,
          ...(res.model ? { model: res.model } : {}),
          ...(res.fallbackReason ? { fallbackReason: res.fallbackReason } : {}),
          ...(res.quotaWindow ? { quotaWindow: res.quotaWindow } : {}),
          updatedAt: nowMs,
        };
        const nextMemory = res.card.memoryNote
          ? compactSeatmateMemory(
              store.getState().memory,
              res.card.memoryNote,
              SEATMATE_MAX_MEMORY,
              nowMs,
            )
          : store.getState().memory;

        store.setState({
          checkIn: nextCheckIn,
          memory: nextMemory,
          checkInLoading: false,
        });
        persist({
          ...extractStored(store.getState()),
          checkIn: nextCheckIn,
          memory: nextMemory,
        });
      } finally {
        if (checkInSeqRef.current === seq) {
          if (inFlightCheckInRef.current === targetFp) {
            inFlightCheckInRef.current = null;
          }
          if (checkInAbortRef.current === abortController) {
            checkInAbortRef.current = null;
          }
          if (isCurrentAccount(startedRev)) {
            store.setState({ checkInLoading: false });
          }
        }
      }
    },
    [store, isCurrentAccount, persist, extractStored, buildLiveSnapshot],
  );

  const generateReaction = useCallback(
    async (
      cacheKey: string,
      kind: 'session_reaction' | 'quiz_reaction',
      event: SeatmateSessionEvent | SeatmateQuizEvent,
      force = false,
    ) => {
      const state = store.getState();
      if (!state.hydrated || !state.prefs.enabled) return;
      if (!force && state.reactions[cacheKey]) return;
      if (inFlightReactionsRef.current.has(cacheKey)) return;

      const startedRev = revisionRef.current;
      const startedReactionEpoch = reactionEpochRef.current;
      const abortController = new AbortController();
      reactionAbortsRef.current.set(cacheKey, abortController);
      inFlightReactionsRef.current.add(cacheKey);
      store.setState((s) => ({
        reactionLoading: { ...s.reactionLoading, [cacheKey]: true },
      }));

      try {
        const latest = store.getState();
        const requestTone = latest.prefs.tone;
        const res = await requestSeatmateCard(
          {
            kind,
            tone: requestTone,
            locale: localeRef.current,
            nickname: latest.prefs.nickname || undefined,
            studyGoal: latest.prefs.studyGoal || undefined,
            snapshot: buildLiveSnapshot(),
            memoryNotes: latest.memory.map((m) => m.text),
            ...(kind === 'session_reaction'
              ? { sessionEvent: event as SeatmateSessionEvent }
              : { quizEvent: event as SeatmateQuizEvent }),
          },
          {
            byokKey: latest.byokKey,
            byokModel: latest.prefs.byokModel,
            canUseServer: canUseServerRef.current,
            signal: abortController.signal,
          },
        );
        if (
          !isCurrentAccount(startedRev) ||
          reactionEpochRef.current !== startedReactionEpoch ||
          abortController.signal.aborted
        ) {
          return;
        }

        const nowMs = Date.now();
        const entry: CachedSeatmateReaction = {
          card: res.card,
          source: res.source,
          tone: requestTone,
          ...(res.model ? { model: res.model } : {}),
          ...(res.fallbackReason ? { fallbackReason: res.fallbackReason } : {}),
          ...(res.quotaWindow ? { quotaWindow: res.quotaWindow } : {}),
          updatedAt: nowMs,
        };
        const cur = store.getState();
        const nextReactions = capSeatmateReactions({ ...cur.reactions, [cacheKey]: entry });
        const nextMemory = res.card.memoryNote
          ? compactSeatmateMemory(cur.memory, res.card.memoryNote, SEATMATE_MAX_MEMORY, nowMs)
          : cur.memory;

        store.setState({
          reactions: nextReactions,
          memory: nextMemory,
        });
        persist({
          ...extractStored(store.getState()),
          reactions: nextReactions,
          memory: nextMemory,
        });
      } finally {
        if (reactionAbortsRef.current.get(cacheKey) === abortController) {
          reactionAbortsRef.current.delete(cacheKey);
        }
        if (reactionEpochRef.current === startedReactionEpoch) {
          inFlightReactionsRef.current.delete(cacheKey);
          if (isCurrentAccount(startedRev)) {
            store.setState((s) => {
              const { [cacheKey]: _done, ...rest } = s.reactionLoading;
              return { reactionLoading: rest };
            });
          }
        }
      }
    },
    [store, isCurrentAccount, persist, extractStored, buildLiveSnapshot],
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim().slice(0, 500);
      if (!text) return;
      const state = store.getState();
      if (!state.hydrated || !state.prefs.enabled || state.chatSending) return;

      const startedRev = revisionRef.current;
      const startedChatEpoch = chatEpochRef.current;
      const nowMs = Date.now();
      const userMsg: SeatmateChatMessage = {
        id: `u-${nowMs}`,
        role: 'user',
        text,
        createdAt: nowMs,
      };
      const priorHistory = state.chat.slice(-8).map((m) => ({ role: m.role, text: m.text }));
      const nextWithUser = [...state.chat, userMsg].slice(-SEATMATE_MAX_CHAT);

      store.setState({
        chat: nextWithUser,
        chatSending: true,
        lastChatFallbackReason: undefined,
        lastChatQuotaWindow: undefined,
      });
      persist({ ...extractStored(store.getState()), chat: nextWithUser });

      try {
        const latest = store.getState();
        const requestTone = latest.prefs.tone;
        const res = await requestSeatmateChat(
          {
            kind: 'chat',
            tone: requestTone,
            locale: localeRef.current,
            nickname: latest.prefs.nickname || undefined,
            studyGoal: latest.prefs.studyGoal || undefined,
            snapshot: buildLiveSnapshot(),
            memoryNotes: latest.memory.map((m) => m.text),
            chatHistory: priorHistory,
            userMessage: text,
          },
          {
            byokKey: latest.byokKey,
            byokModel: latest.prefs.byokModel,
            canUseServer: canUseServerRef.current,
          },
        );
        if (!isCurrentAccount(startedRev) || chatEpochRef.current !== startedChatEpoch) return;

        const replyMsg: SeatmateChatMessage = {
          id: `m-${Date.now()}`,
          role: 'model',
          text: res.reply,
          createdAt: Date.now(),
          tone: requestTone,
          source: res.source,
        };
        const updatedChat = [...store.getState().chat, replyMsg].slice(-SEATMATE_MAX_CHAT);
        store.setState({
          chat: updatedChat,
          chatSending: false,
          lastChatFallbackReason: res.fallbackReason,
          lastChatQuotaWindow: res.quotaWindow,
        });
        persist({ ...extractStored(store.getState()), chat: updatedChat });
      } finally {
        if (isCurrentAccount(startedRev) && chatEpochRef.current === startedChatEpoch) {
          store.setState({ chatSending: false });
        }
      }
    },
    [store, isCurrentAccount, persist, extractStored, buildLiveSnapshot],
  );

  const coreValue = useMemo<SeatmateCoreContextValue>(
    () => ({
      store,
      uid,
      guestMode,
      canUseServer,
      updatePrefs,
      flushPrefs,
      setByokModel: setByokModelAction,
      setByokSessionOnly,
      testAndSaveByokKey,
      clearByokKey: clearByokKeyAction,
      clearHistory: clearHistoryAction,
      clearChat,
      clearMemory,
      ensureCheckIn,
      generateReaction,
      sendMessage,
    }),
    [
      store,
      uid,
      guestMode,
      canUseServer,
      updatePrefs,
      flushPrefs,
      setByokModelAction,
      setByokSessionOnly,
      testAndSaveByokKey,
      clearByokKeyAction,
      clearHistoryAction,
      clearChat,
      clearMemory,
      ensureCheckIn,
      generateReaction,
      sendMessage,
    ],
  );

  const progressValue = useMemo<SeatmateProgressContextValue>(
    () => ({
      snapshot,
      fingerprint,
      reviewerLoading,
    }),
    [snapshot, fingerprint, reviewerLoading],
  );

  return (
    <SeatmateCoreContext.Provider value={coreValue}>
      <SeatmateProgressContext.Provider value={progressValue}>
        {children}
      </SeatmateProgressContext.Provider>
    </SeatmateCoreContext.Provider>
  );
}

export function useSeatmateConfig() {
  const ctx = useSeatmateCoreContext();
  const hydrated = useStore(ctx.store, (s) => s.hydrated);
  const prefs = useStore(ctx.store, (s) => s.prefs);
  const hasByokKey = useStore(ctx.store, (s) => Boolean(s.byokKey));
  const activeSource: SeatmateSource = resolveActiveSeatmateSource({
    byokKey: hasByokKey ? 'set' : null,
    canUseServer: ctx.canUseServer,
  });

  const setEnabled = useCallback(
    (enabled: boolean) => ctx.updatePrefs({ enabled }),
    [ctx],
  );
  const setTone = useCallback(
    (tone: SeatmateTone) => ctx.updatePrefs({ tone }),
    [ctx],
  );
  const setNickname = useCallback(
    (nickname: string) =>
      ctx.updatePrefs({ nickname: nickname.slice(0, 32) }, { debouncePersist: true }),
    [ctx],
  );
  const setStudyGoal = useCallback(
    (studyGoal: string) =>
      ctx.updatePrefs({ studyGoal: studyGoal.slice(0, 120) }, { debouncePersist: true }),
    [ctx],
  );

  return {
    hydrated,
    prefs,
    hasByokKey,
    activeSource,
    guestMode: ctx.guestMode,
    canUseServer: ctx.canUseServer,
    setEnabled,
    setTone,
    setNickname,
    setStudyGoal,
    flushPrefs: ctx.flushPrefs,
    setByokSessionOnly: ctx.setByokSessionOnly,
    setByokModel: ctx.setByokModel,
    testAndSaveByokKey: ctx.testAndSaveByokKey,
    clearByokKey: ctx.clearByokKey,
    clearHistory: ctx.clearHistory,
    clearMemory: ctx.clearMemory,
  };
}

export function useSeatmateCheckIn(isFocused = true) {
  const ctx = useSeatmateCoreContext();
  const progress = useSeatmateProgressContext();
  const hydrated = useStore(ctx.store, (s) => s.hydrated);
  const enabled = useStore(ctx.store, (s) => s.prefs.enabled);
  const tone = useStore(ctx.store, (s) => s.prefs.tone);
  const checkIn = useStore(ctx.store, (s) => s.checkIn);
  const loading = useStore(ctx.store, (s) => s.checkInLoading);
  const hasByokKey = useStore(ctx.store, (s) => Boolean(s.byokKey));

  const activeSource: SeatmateSource = resolveActiveSeatmateSource({
    byokKey: hasByokKey ? 'set' : null,
    canUseServer: ctx.canUseServer,
  });

  useEffect(() => {
    if (!isFocused || !hydrated || !enabled || progress.reviewerLoading) return;
    if (checkIn?.fingerprint === progress.fingerprint) return;
    void ctx.ensureCheckIn(false);
  }, [
    isFocused,
    hydrated,
    enabled,
    progress.reviewerLoading,
    checkIn?.fingerprint,
    progress.fingerprint,
    ctx.ensureCheckIn,
  ]);

  const refreshCheckIn = useCallback(() => {
    void ctx.ensureCheckIn(true);
  }, [ctx]);

  const setTone = useCallback(
    (nextTone: SeatmateTone) => ctx.updatePrefs({ tone: nextTone }),
    [ctx],
  );

  return {
    hydrated,
    enabled,
    tone,
    checkIn,
    loading: loading || (progress.reviewerLoading && !checkIn),
    activeSource,
    refreshCheckIn,
    setTone,
  };
}

export function useSeatmateReaction(cacheKey: string) {
  const ctx = useSeatmateCoreContext();
  const hydrated = useStore(ctx.store, (s) => s.hydrated);
  const enabled = useStore(ctx.store, (s) => s.prefs.enabled);
  const tone = useStore(ctx.store, (s) => s.prefs.tone);
  const reaction = useStore(ctx.store, (s) => s.reactions[cacheKey] ?? null);
  const loading = useStore(ctx.store, (s) => Boolean(s.reactionLoading[cacheKey]));
  const hasByokKey = useStore(ctx.store, (s) => Boolean(s.byokKey));

  const activeSource: SeatmateSource = resolveActiveSeatmateSource({
    byokKey: hasByokKey ? 'set' : null,
    canUseServer: ctx.canUseServer,
  });

  const generate = useCallback(
    (
      kind: 'session_reaction' | 'quiz_reaction',
      event: SeatmateSessionEvent | SeatmateQuizEvent,
      force = false,
    ) => ctx.generateReaction(cacheKey, kind, event, force),
    [ctx, cacheKey],
  );

  return {
    hydrated,
    enabled,
    tone,
    reaction,
    loading,
    activeSource,
    generateReaction: generate,
  };
}

export function useSeatmateChat() {
  const ctx = useSeatmateCoreContext();
  const progress = useSeatmateProgressContext();
  const hydrated = useStore(ctx.store, (s) => s.hydrated);
  const prefs = useStore(ctx.store, (s) => s.prefs);
  const messages = useStore(ctx.store, (s) => s.chat);
  const memory: SeatmateMemoryNote[] = useStore(ctx.store, (s) => s.memory);
  const sending = useStore(ctx.store, (s) => s.chatSending);
  const lastFallbackReason = useStore(ctx.store, (s) => s.lastChatFallbackReason);
  const lastQuotaWindow = useStore(ctx.store, (s) => s.lastChatQuotaWindow);
  const hasByokKey = useStore(ctx.store, (s) => Boolean(s.byokKey));

  const activeSource: SeatmateSource = resolveActiveSeatmateSource({
    byokKey: hasByokKey ? 'set' : null,
    canUseServer: ctx.canUseServer,
  });

  const setTone = useCallback(
    (tone: SeatmateTone) => ctx.updatePrefs({ tone }),
    [ctx],
  );

  const setEnabled = useCallback(
    (enabled: boolean) => ctx.updatePrefs({ enabled }),
    [ctx],
  );

  return {
    hydrated,
    prefs,
    messages,
    memory,
    sending,
    activeSource,
    guestMode: ctx.guestMode,
    hasByokKey,
    snapshot: progress.snapshot,
    lastFallbackReason,
    lastQuotaWindow,
    sendMessage: ctx.sendMessage,
    clearChat: ctx.clearChat,
    clearMemory: ctx.clearMemory,
    setTone,
    setEnabled,
  };
}

export type { SeatmateCard, CachedSeatmateCheckIn, CachedSeatmateReaction };
