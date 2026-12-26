import AsyncStorage from '@react-native-async-storage/async-storage';
import { empty, type Journal } from './journalCore';
import { isSyncMeta, newMeta, track } from './syncMerge';
import type { StudyState } from './studySync';

export type Edit = (old: Journal) => Partial<Journal>;
type Operation = (state: StudyState) => StudyState;

function restore(raw: string | null, uid: string): StudyState {
  if (!raw) return { data: empty(), meta: newMeta() };
  const { _studySync, ...data } = JSON.parse(raw);
  if (
    !Array.isArray(data.stars) ||
    !Array.isArray(data.custom) ||
    !data.marks ||
    typeof data.marks !== 'object' ||
    (_studySync !== undefined && !isSyncMeta(_studySync, uid))
  )
    throw new Error('Invalid study journal');
  return { data: { ...empty(), ...data }, meta: _studySync ?? newMeta() };
}

function reuseSlots(target: Journal, previous: Journal) {
  for (const field of ['saved', 'examAttempt'] as const) {
    if (JSON.stringify(target[field]) === JSON.stringify(previous[field]))
      Object.assign(target, { [field]: previous[field] });
  }
}

// A tab can hold an old view of the same localStorage record. Inside the lock,
// replay only still-unsaved local edits against the latest device counters.
// A stale cloud merge is discarded and retried by the sync engine.
export async function openJournal(
  uid: string,
  changed: (state: StudyState, source: 'tab' | 'remote' | 'local') => void,
  savingError: (failed: boolean) => void,
) {
  const key = 'pabantay:study:v1:' + uid;
  let raw = await AsyncStorage.getItem(key);
  let state = restore(raw, uid);
  const web = typeof window !== 'undefined' && typeof window.document !== 'undefined';
  const locks = web ? window.navigator.locks : undefined;
  const edits: Operation[] = [];
  let durable = state.data;
  let dirty = false;
  let failed = false;
  let tail = Promise.resolve();

  async function persist() {
    if (web) {
      const latest = await AsyncStorage.getItem(key);
      if (latest !== raw) {
        const base = restore(latest, uid);
        // Preserve the previous object identities used by the exam player to
        // reject callbacks from an earlier attempt, including during replay.
        reuseSlots(base.data, durable);
        durable = base.data;
        const merged = edits.reduce((value, edit) => edit(value), base);
        // Keep mounted exam and practice screens stable on unrelated tab changes.
        reuseSlots(merged.data, state.data);
        raw = latest;
        state = merged;
        dirty = edits.length > 0;
        changed(state, 'tab');
      }
    }
    if (!dirty) return;
    const snapshot = JSON.stringify({ ...state.data, _studySync: state.meta });
    const count = edits.length;
    const written = state;
    await AsyncStorage.setItem(key, snapshot);
    raw = snapshot;
    durable = written.data;
    edits.splice(0, count);
    dirty = state !== written;
    if (failed) savingError(false);
    failed = false;
  }

  function schedule() {
    tail = tail
      .then(() => (locks ? locks.request(key, persist) : persist()))
      .catch(() => {
        failed = true;
        savingError(true);
      });
  }

  function commit(next: StudyState, source: 'tab' | 'remote' | 'local', edit?: Operation) {
    if (next.data === state.data && next.meta === state.meta) return;
    if (edit) edits.push(edit);
    state = { data: next.data, meta: next.meta };
    dirty = true;
    schedule();
    changed(state, source);
  }

  function mutate(edit: Operation, load = false) {
    commit(edit(state), load ? 'remote' : 'local', edit);
  }

  function update(fn: Edit) {
    const now = Date.now();
    const { saved, examAttempt } = state.data;
    mutate((previous) => {
      const patch = fn(previous.data);
      if (!Object.keys(patch).length) return previous;
      const data = { ...previous.data, ...patch };
      // If the tab that acquired the lock first replaced a resume slot,
      // a late effect from the previous deck must not clear or overwrite it.
      if (previous.data.saved !== saved) data.saved = previous.data.saved;
      if (previous.data.examAttempt !== examAttempt) data.examAttempt = previous.data.examAttempt;
      track(previous.meta, previous.data, data, now);
      return { data, meta: previous.meta };
    });
  }

  const refresh = (event: StorageEvent) => {
    if (event.key === key && event.newValue !== raw) schedule();
  };
  if (web) window.addEventListener('storage', refresh);

  return {
    read: () => state,
    update,
    mutate,
    apply: (merged: StudyState) => commit(merged, 'remote'),
    async flush() {
      if (failed) schedule();
      let observed;
      do {
        observed = tail;
        await observed;
      } while (observed !== tail);
      if (failed) throw new Error('Could not persist study journal');
    },
    close() {
      if (web) window.removeEventListener('storage', refresh);
    },
  };
}
