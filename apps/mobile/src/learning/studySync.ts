import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabaseClient } from '../services/supabase';
import { mergeStudy, type Snapshot, type SyncMeta, type Conflict } from './syncMerge';
import type { Journal } from './journalCore';

export function studySync(
  uid: string,
  current: () => boolean,
  read: () => { data: Journal; meta: SyncMeta },
  apply: (data: Journal, meta: SyncMeta, conflict?: Conflict) => void,
) {
  const client = getSupabaseClient();
  let active = true,
    busy = false;
  let timer: ReturnType<typeof setTimeout>;
  const abort = new AbortController();
  async function sync() {
    if (!client || !active || !current() || busy) return;
    busy = true;
    try {
      const pull = await client
        .rpc('pabantay_study_snapshot', { owner_id: uid })
        .abortSignal(abort.signal);
      if (pull.error || !active || !current()) return;
      const { data, meta } = read();
      const result = mergeStudy(uid, data, meta, pull.data as Snapshot);
      if (Object.values(result.changes).some((rows) => rows.length)) {
        const push = await client
          .rpc('pabantay_study_apply', {
            owner_id: uid,
            expected: pull.data,
            changes: result.changes,
          })
          .abortSignal(abort.signal);
        if (push.error || !active || !current()) return;
        if (!push.data || read().data !== data) {
          queue();
          return;
        }
      }
      apply(result.data, result.meta, result.conflict);
      await AsyncStorage.setItem(
        'pabantay:study:sync-meta:v1:' + uid,
        JSON.stringify({ lastSyncedAt: Date.now() }),
      );
    } catch {
      // Local counters and timestamps remain durable until the next successful pull.
    } finally {
      busy = false;
    }
  }
  function queue() {
    clearTimeout(timer);
    timer = setTimeout(sync, 750);
  }
  const interval = setInterval(sync, 60000);
  const listener = AppState.addEventListener('change', (state) => {
    if (state === 'active') queue();
  });
  queue();
  return {
    queue,
    stop() {
      active = false;
      abort.abort();
      clearTimeout(timer);
      clearInterval(interval);
      listener.remove();
    },
  };
}
