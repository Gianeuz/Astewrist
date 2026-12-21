import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStore, useStore } from 'zustand';
import { empty, type Journal } from './journalCore';
import { useAstewristStore } from '../store/useAstewristStore';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useAppTheme } from '../components/ui';

function createJournal() {
  return createStore<{ data: Journal; ready: boolean; error: string }>(() => ({
    data: empty(),
    ready: false,
    error: '',
  }));
}
const Context = createContext<ReturnType<typeof createJournal> | null>(null);
export function useJournal() {
  const store = useContext(Context)!;
  const data = useStore(store, (s) => s.data);
  const update = useMemo(
    () => (fn: (old: Journal) => Partial<Journal>) =>
      store.setState((s) => ({ data: { ...s.data, ...fn(s.data) } })),
    [store],
  );
  return { data, update };
}

export function useJournalSelector<T>(selector: (data: Journal) => T): T {
  const store = useContext(Context);
  if (!store) throw new Error('useJournalSelector must be used within JournalProvider');
  return useStore(store, (s) => selector(s.data));
}
export function JournalProvider({
  children,
  uid,
}: {
  children: React.ReactNode;
  uid: string | null;
}) {
  const [store] = useState(createJournal);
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
    if (uid)
      void AsyncStorage.getItem(storageKey)
        .then((raw) => {
          if (!alive) return;
          const data = raw ? JSON.parse(raw) : empty();
          store.setState({ data, ready: true });
          writable = true;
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
      writes = writes
        .then(() => AsyncStorage.setItem(storageKey, JSON.stringify(s.data)))
        .catch(fail);
    });
    const unsub = useAstewristStore.subscribe((s, prev) => {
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
      {error ? <Text style={{ color: colors.dangerText }}>{error}</Text> : null}
      {children}
    </Context.Provider>
  );
}
