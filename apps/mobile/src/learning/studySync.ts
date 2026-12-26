import type { RealtimeChannel } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseClient } from '../services/supabase';
import { isStudySnapshot, mergeStudy, type SyncMeta } from './syncMerge';
import type { Journal } from './journalCore';

export type StudyStatus = 'disabled' | 'pending' | 'syncing' | 'synced' | 'offline' | 'attention';
export type StudyState = { data: Journal; meta: SyncMeta };
export const cursorKey = (uid: string) => 'pabantay:study:sync-meta:v1:' + uid;

export function studySync(
  uid: string,
  current: () => boolean,
  read: () => StudyState,
  apply: (merged: StudyState) => void,
  status: (value: StudyStatus, at?: number) => void,
  flush: () => Promise<void>,
) {
  const client = current() ? getSupabaseClient() : null;
  let active = true;
  let request: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending = false;
  let failures = 0;
  let revision = -1;
  let announced = -1;
  const valid = () => active && current();
  const schedule = (ms: number) => {
    if (!valid()) return;
    clearTimeout(timer);
    timer = setTimeout(sync, ms);
  };
  function queue() {
    if (!valid()) return;
    if (failures === 0) status('pending');
    schedule(750);
  }
  const syncNow = () => schedule(0);
  function retry(temporary: boolean) {
    if (!valid()) return;
    failures++;
    status(temporary && failures < 5 ? 'offline' : 'attention');
    if (temporary) schedule(Math.min(30000, 1000 * 2 ** Math.min(failures - 1, 5)));
  }

  async function sync() {
    if (!valid() || !client) return;
    if (request) {
      pending = true;
      return;
    }
    const abort = new AbortController();
    request = abort;
    const timeout = setTimeout(() => abort.abort(), 15000);
    status('syncing');
    // Local quota errors and invalid data need attention. Network errors can retry.
    let network = false;
    try {
      await flush();
      if (!valid()) return;
      network = true;
      const pull = await client
        .rpc('pabantay_study_snapshot', { owner_id: uid })
        .abortSignal(abort.signal);
      if (!valid()) return;
      if (pull.error) return retry(!pull.status || pull.status >= 500 || pull.status === 429);
      network = false;
      if (!isStudySnapshot(uid, pull.data)) return retry(false);
      const snapshot = pull.data;
      await flush();
      if (!valid()) return;
      const { data, meta } = read();
      const result = mergeStudy(uid, data, meta, snapshot);
      revision = snapshot.revision;
      if (Object.values(result.changes).some((rows) => rows.length)) {
        network = true;
        const push = await client
          .rpc('pabantay_study_apply', {
            owner_id: uid,
            expected: snapshot,
            changes: result.changes,
          })
          .abortSignal(abort.signal);
        if (!valid()) return;
        if (push.error) return retry(!push.status || push.status >= 500 || push.status === 429);
        network = false;
        if (push.data !== true) {
          // Another client won the compare-and-swap. Fetch its revision and rebase.
          status('pending');
          schedule(250);
          return;
        }
        revision++;
        if (read().data !== data || read().meta !== meta) {
          pending = true;
          return;
        }
      }

      apply(result);
      await flush();
      if (!valid()) return;
      if (announced > revision) {
        // Consume this hint once. An unavailable revision must not spin.
        announced = revision;
        schedule(100);
        return;
      }
      if (read().data !== result.data || read().meta !== result.meta) {
        pending = true;
        return;
      }
      failures = 0;
      if (result.conflicts.length) {
        status('attention');
        return;
      }
      const at = Date.now();
      await AsyncStorage.setItem(cursorKey(uid), JSON.stringify({ lastSyncedAt: at }));
      if (!valid()) return;
      if (announced > revision) pending = true;
      else if (read().data === result.data && read().meta === result.meta) status('synced', at);
    } catch {
      retry(network);
    } finally {
      clearTimeout(timeout);
      request = undefined;
      if (pending && valid()) {
        pending = false;
        syncNow();
      }
    }
  }

  function changed({ new: row }: { new: Record<string, unknown> }) {
    if (!valid() || row.user_id !== uid || typeof row.revision !== 'number') return;
    if (row.revision <= Math.max(announced, revision)) return;
    announced = row.revision;
    if (!request) schedule(100);
  }
  const filter = {
    schema: 'public',
    table: 'pabantay_study_versions',
    filter: 'user_id=eq.' + uid,
  };
  // A Realtime setup failure must leave local saves and periodic pulls working.
  let channel: RealtimeChannel | undefined;
  try {
    channel = client?.channel('pabantay:study:' + uid);
    channel
      ?.on('postgres_changes', { ...filter, event: 'INSERT' }, changed)
      .on('postgres_changes', { ...filter, event: 'UPDATE' }, changed)
      .subscribe((state) => {
        if (state === 'SUBSCRIBED') syncNow();
      });
  } catch {
    if (client && channel) void client.removeChannel(channel);
    channel = undefined;
  }
  const interval = setInterval(() => {
    if (AppState.currentState !== 'background') syncNow();
  }, 60000);
  const listener = AppState.addEventListener('change', (state) => {
    if (state === 'active') syncNow();
  });
  if (typeof window !== 'undefined') window.addEventListener?.('online', syncNow);
  if (client) syncNow();
  else if (valid()) status('attention');
  return {
    queue,
    syncNow,
    stop() {
      if (!active) return;
      active = false;
      request?.abort();
      clearTimeout(timer);
      clearInterval(interval);
      listener.remove();
      if (channel && client) void client.removeChannel(channel);
      if (typeof window !== 'undefined') window.removeEventListener?.('online', syncNow);
    },
  };
}
