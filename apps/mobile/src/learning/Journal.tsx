import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStore, useStore } from 'zustand';
import { empty, type Journal } from './journalCore';
import { useAstewristStore } from '../store/useAstewristStore';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useAppTheme } from '../components/ui';
import { openJournal, type Edit } from './journalStorage';
import { cursorKey, studySync, type StudyStatus } from './studySync';
import { resolveConflict, type Conflict } from './syncMerge';

type SyncControls = {
  status: StudyStatus;
  lastSyncedAt?: number;
  syncNow: () => void;
  conflict?: Conflict;
  localUpdatedAt?: number;
  resolve: (load: boolean) => void;
  notice: boolean;
  dismissNotice: () => void;
};
const disabled: SyncControls = {
  status: 'disabled',
  syncNow() {},
  resolve() {},
  notice: false,
  dismissNotice() {},
};
function createJournal() {
  return createStore<{
    data: Journal;
    ready: boolean;
    error: 'save' | 'restore' | null;
    update: (fn: Edit) => void;
    sync: SyncControls;
    practiceVersion: number;
    examVersion: number;
  }>((set) => ({
    data: empty(),
    ready: false,
    error: null,
    sync: disabled,
    practiceVersion: 0,
    examVersion: 0,
    update: (fn) =>
      set((s) => {
        const changes = fn(s.data);
        return Object.keys(changes).length ? { data: { ...s.data, ...changes } } : s;
      }),
  }));
}
const Context = createContext<ReturnType<typeof createJournal> | null>(null);
function useJournalStore() {
  const store = useContext(Context);
  if (!store) throw new Error('Journal hooks must be used within JournalProvider');
  return store;
}

export function useInitialJournal<T>(select: (data: Journal) => T): T {
  const store = useJournalStore();
  const [initial] = useState(() => select(store.getState().data));
  return initial;
}

export function useStudySync() {
  return useStore(useJournalStore(), (s) => s.sync);
}

export function useRemoteVersion(field: 'practiceVersion' | 'examVersion') {
  return useStore(useJournalStore(), (s) => s[field]);
}

// A mounted deck owns a fixed set of prompts. Reject late effects and countdown
// callbacks once a remote change has replaced that deck.
export function useJournalUpdate(protectPractice = false) {
  const store = useJournalStore();
  return useMemo(() => {
    const version = store.getState().practiceVersion;
    return (fn: Edit) => {
      const s = store.getState();
      if (!protectPractice || version === s.practiceVersion) s.update(fn);
    };
  }, [store, protectPractice]);
}

export function useJournalSelector<T>(selector: (data: Journal) => T): T {
  return useStore(useJournalStore(), (s) => selector(s.data));
}

export function JournalProvider({
  children,
  uid,
}: {
  children: React.ReactNode;
  uid: string | null;
}) {
  const store = useMemo(createJournal, [uid]);
  const ready = useStore(store, (s) => s.ready);
  const error = useStore(store, (s) => s.error);
  const { colors } = useAppTheme();
  const fil = useAstewristStore((s) => s.locale === 'fil');
  useEffect(() => {
    let alive = true;
    let journal: Awaited<ReturnType<typeof openJournal>> | undefined;
    let engine: ReturnType<typeof studySync> | undefined;
    const enabled = process.env.EXPO_PUBLIC_STUDY_SYNC === 'true';
    const current = () =>
      alive &&
      !!uid &&
      useAstewristStore.getState().cloudUserId === uid &&
      !useAstewristStore.getState().guestMode;
    const controls = (patch: Partial<SyncControls>) => {
      if (current()) store.setState(({ sync }) => ({ sync: { ...sync, ...patch } }));
    };
    const stop = () => {
      alive = false;
      engine?.stop();
      journal?.close();
    };
    async function start(id: string) {
      const noticeKey = 'pabantay:study:notice:v1:' + id;
      const disk = await openJournal(
        id,
        ({ data, meta }, source) => {
          if (!current()) return;
          const conflict = enabled ? meta.conflicts?.[0] : undefined;
          store.setState((s) => ({
            data,
            practiceVersion:
              s.practiceVersion + Number(source !== 'local' && s.data.saved !== data.saved),
            examVersion:
              s.examVersion + Number(source !== 'local' && s.data.examAttempt !== data.examAttempt),
            ...(enabled &&
              (conflict || s.sync.conflict) && {
                sync: {
                  ...s.sync,
                  conflict,
                  localUpdatedAt: conflict && meta.slots[conflict.field],
                  status: conflict ? ('attention' as const) : ('pending' as const),
                },
              }),
          }));
          if (source !== 'remote') engine?.queue();
        },
        (failed) => {
          if (!current()) return;
          store.setState({ error: failed ? 'save' : null });
          if (failed && enabled) controls({ status: 'attention' });
        },
      );
      if (!current()) return disk.close();
      journal = disk;
      if (enabled) {
        const [cursor, seen] = await Promise.all([
          AsyncStorage.getItem(cursorKey(id)).catch(() => null),
          AsyncStorage.getItem(noticeKey).catch(() => null),
        ]);
        if (!current()) return;
        let lastSyncedAt: number | undefined;
        try {
          const at = cursor && JSON.parse(cursor).lastSyncedAt;
          if (Number.isFinite(at)) lastSyncedAt = at;
        } catch {
          /* A missing cursor only affects the last-success label. */
        }
        const { meta } = disk.read();
        const conflict = meta.conflicts?.[0];
        controls({
          status: conflict ? 'attention' : 'pending',
          conflict,
          localUpdatedAt: conflict && meta.slots[conflict.field],
          lastSyncedAt,
          notice: !seen,
          dismissNotice: () => {
            if (!current()) return;
            controls({ notice: false });
            void AsyncStorage.setItem(noticeKey, '1').catch(() => undefined);
          },
          syncNow: () => engine?.syncNow(),
          resolve: (load) => {
            if (!current()) return;
            const choice = store.getState().sync.conflict;
            if (!choice) return;
            disk.mutate(({ data, meta }) => {
              const latest = meta.conflicts?.[0];
              if (
                !latest ||
                latest.field !== choice.field ||
                latest.remote.updated_at !== choice.remote.updated_at
              )
                return { data, meta };
              return resolveConflict(data, meta, choice, load);
            }, load);
            engine?.syncNow();
          },
        });
        engine = studySync(
          id,
          current,
          disk.read,
          disk.apply,
          (status, at) => {
            const { sync, error } = store.getState();
            controls({
              status: sync.conflict || error ? 'attention' : status,
              ...(at && { lastSyncedAt: at }),
            });
          },
          disk.flush,
        );
      }
      store.setState({ data: disk.read().data, update: disk.update, ready: true });
    }
    if (uid && current()) {
      void start(uid).catch(() => {
        if (!current()) return;
        engine?.stop();
        journal?.close();
        store.setState({ ready: true, error: 'restore' });
        if (enabled) controls({ status: 'attention' });
      });
    } else store.setState({ ready: true });
    const unsub = useAstewristStore.subscribe((s, prev) => {
      if (!alive) return;
      if (uid && (s.cloudUserId !== uid || s.guestMode)) {
        stop();
        store.setState({ data: empty(), ready: false, sync: disabled, update() {} });
        return;
      }
      if (!uid && prev.guestMode && !s.guestMode) {
        store.setState({ data: empty() });
        return;
      }
      const old = prev.session,
        finished = s.session.status === 'completed';
      if (
        !old.id ||
        !old.config ||
        old.status === 'completed' ||
        old.status === 'ended_early' ||
        prev.cloudUserId !== uid ||
        s.cloudUserId !== uid ||
        (!s.guestMode && !uid)
      )
        return;
      if (!finished && s.session.status !== 'ended_early' && s.session.id === old.id) return;
      const run = {
        id: old.id,
        at: Date.now(),
        title: old.config.title,
        seconds: Math.min(
          old.config.durationMinutes * 60,
          finished ? s.session.elapsedSec : old.elapsedSec,
        ),
        completed: finished,
      };
      store.getState().update((data) => ({ runs: [run, ...data.runs].slice(0, 1000) }));
    });
    return () => {
      stop();
      unsub();
    };
  }, [store, uid]);
  if (uid && !ready)
    return (
      <View style={{ flex: 1, padding: 16, backgroundColor: colors.canvas }}>
        <LoadingSkeleton shape="rows" />
      </View>
    );
  return (
    <Context.Provider value={store}>
      {error && (
        <Text accessibilityRole="alert" style={{ color: colors.dangerText }}>
          {error === 'save'
            ? fil
              ? 'Hindi ma-save ang pag-aaral sa device na ito.'
              : 'Study history could not be saved on this device.'
            : fil
              ? 'Hindi maibalik ang kasaysayan. Pansamantala ang mga pagbabago.'
              : 'Could not restore study history. Changes are temporary.'}
        </Text>
      )}
      {children}
    </Context.Provider>
  );
}
