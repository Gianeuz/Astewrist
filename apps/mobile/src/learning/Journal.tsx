import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Button, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStore, useStore } from 'zustand';
import { empty, type Journal } from './journalCore';
import { useAstewristStore } from '../store/useAstewristStore';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useAppTheme } from '../components/ui';

import { studySync } from './studySync';
import { newMeta, track, type Conflict } from './syncMerge';

function createJournal() {
  return createStore<{ data: Journal; ready: boolean; error: string }>(() => ({
    data: empty(),
    ready: false,
    error: '',
  }));
}
const Context = createContext<ReturnType<typeof createJournal> | null>(null);
function useJournalStore() {
  const store = useContext(Context);
  if (!store) throw new Error('Journal hooks must be used within JournalProvider');
  return store;
}

// A resumed deck is fixed for the run. Re-reading the resume slot on every
// draft write would rebuild the very screen that produced the edit.
export function useInitialJournal<T>(select: (data: Journal) => T): T {
  const store = useJournalStore();
  const [initial] = useState(() => select(store.getState().data));
  return initial;
}

export function useJournalUpdate() {
  const store = useJournalStore();
  return useMemo(
    () => (fn: (old: Journal) => Partial<Journal>) =>
      store.setState((s) => {
        const changes = fn(s.data);
        return Object.keys(changes).length ? { data: { ...s.data, ...changes } } : s;
      }),
    [store],
  );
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
  const [conflict, setConflict] = useState<Conflict>();
  const resolve = React.useRef((load: boolean) => {});

  const ready = useStore(store, (s) => s.ready);
  const error = useStore(store, (s) => s.error);
  const { colors } = useAppTheme();
  useEffect(() => {
    let alive = true;
    const storageKey = 'pabantay:study:v1:' + uid;
    let writes = Promise.resolve();
    const fail = () => {
      if (alive) store.setState({ error: 'Study history could not be saved on this device.' });
    };
    let writable = false;
    let meta = newMeta();
    let engine: ReturnType<typeof studySync> | undefined;
    let applying = false;
    const current = () =>
      alive &&
      !!uid &&
      useAstewristStore.getState().cloudUserId === uid &&
      !useAstewristStore.getState().guestMode;
    setConflict(undefined);
    if (uid && current())
      void AsyncStorage.getItem(storageKey)
        .then((raw) => {
          if (!current()) return;
          const { _studySync, ...data } = raw ? JSON.parse(raw) : empty();
          meta = _studySync ?? newMeta();
          store.setState({ data, ready: true });
          writable = true;
          if (process.env.EXPO_PUBLIC_STUDY_SYNC === 'true') {
            engine = studySync(
              uid,
              current,
              () => ({ data: store.getState().data, meta }),
              (merged, updated, prompt) => {
                applying = true;
                meta = updated;
                store.setState({ data: merged });
                applying = false;
                setConflict(prompt);
                resolve.current = (load) => {
                  if (!prompt || !current()) return;
                  const { field, remote } = prompt;
                  meta.slots[field] = Math.max(Date.now(), Date.parse(remote.updated_at) + 1);
                  applying = true;
                  store.setState(({ data }) => ({
                    data: { ...data, [field]: load ? remote.payload_json : data[field] },
                  }));
                  applying = false;
                  setConflict(undefined);
                  engine?.queue();
                };
              },
            );
          }
        })
        .catch(() => {
          if (alive)
            store.setState({
              ready: true,
              error: 'Could not restore study history. Changes are temporary.',
            });
        });
    else store.setState({ ready: true });
    const off = store.subscribe((s, prev) => {
      if (!uid || !writable || s.data === prev.data) return;
      if (!applying && engine) {
        track(meta, prev.data, s.data, Date.now());
        engine.queue();
      }
      const snapshot = JSON.stringify({ ...s.data, _studySync: meta });
      writes = writes.then(() => AsyncStorage.setItem(storageKey, snapshot)).catch(fail);
    });
    const unsub = useAstewristStore.subscribe((s, prev) => {
      if (uid && (s.cloudUserId !== uid || s.guestMode)) {
        writable = false;
        engine?.stop();
        setConflict(undefined);
        store.setState({ data: empty(), ready: false });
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
      store.setState(({ data }) => ({
        data: { ...data, runs: [run, ...data.runs].slice(0, 1000) },
      }));
    });
    return () => {
      alive = false;
      engine?.stop();
      off();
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
      {conflict && uid && (
        <View style={{ padding: 12, backgroundColor: colors.canvas }}>
          <Text style={{ color: colors.text }}>Unfinished practice found on another device</Text>
          <Button title="Keep this device" onPress={() => resolve.current(false)} />
          <Button title="Load newer progress" onPress={() => resolve.current(true)} />
        </View>
      )}
      {error ? <Text style={{ color: colors.dangerText }}>{error}</Text> : null}
      {children}
    </Context.Provider>
  );
}
