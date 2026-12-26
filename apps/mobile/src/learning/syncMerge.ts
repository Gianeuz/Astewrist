import type { Journal, Mark } from './journalCore';
import { bookmarkKey, cardKey, shareable } from './syncValidation';
export { isStudySnapshot, isSyncMeta } from './syncValidation';

type Slot = 'saved' | 'examAttempt';
const slots = ['saved', 'examAttempt'] as const;
type Counts = [number, number];
export type SyncMeta = {
  device: string;
  // Cumulative per-device counters survive lost responses and process restarts.
  attempts: Record<string, Counts>;
  stars: Record<string, number>;
  slots: Partial<Record<Slot, number>>;
  // Last common version per slot. A larger local timestamp means it was edited.
  bases?: Partial<Record<Slot, { at: number; device: string }>>;
  conflicts?: Conflict[];
};
type RemoteMark = {
  user_id: string;
  card_key: string;
  tries: number;
  right_count: number;
  last_correct: boolean;
  due_at: string;
  interval_days: number;
  level: Mark['level'];
  updated_at: string;
  ack: Record<string, Counts>;
  client_id: string;
};
type Bookmark = {
  user_id: string;
  target_key: string;
  target_type: 'card' | 'lesson';
  deleted_at: string | null;
  updated_at: string;
};
type Resume = {
  user_id: string;
  slot: 'study' | 'exam';
  payload_json: NonNullable<Journal[Slot]> | null;
  device_label: string;
  updated_at: string;
  cleared_at: string | null;
};
export type Changes = { marks: RemoteMark[]; stars: Bookmark[]; slots: Resume[] };
export type Snapshot = Changes & { revision: number };
export type Conflict = { field: Slot; remote: Resume };
export const newMeta = (): SyncMeta => ({
  device: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
  attempts: {},
  stars: {},
  slots: {},
});
const iso = (at: number) => new Date(at).toISOString();
const reviewed = (m: Mark) => Math.max(0, m.due - (m.last ? m.interval * 86400000 : 600000));

// Postgres jsonb can change key order and JSON omits optional undefined fields.
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b))
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((value, index) => same(value, b[index]))
    );
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  return (
    Object.keys(left).every((k) => same(left[k], right[k])) &&
    Object.keys(right).every((k) => right[k] === undefined || Object.hasOwn(left, k))
  );
}

export function track(meta: SyncMeta, old: Journal, next: Journal, now: number) {
  if (old.marks !== next.marks)
    for (const [id, m] of Object.entries(next.marks)) {
      const prev = old.marks[id];
      if (prev === m || !cardKey(id)) continue;
      const [tries, right] = meta.attempts[id] ?? [0, 0];
      meta.attempts[id] = [
        tries + Math.max(0, m.tries - (prev?.tries ?? 0)),
        right + Math.max(0, m.right - (prev?.right ?? 0)),
      ];
    }
  if (old.stars !== next.stars) {
    const before = new Set(old.stars),
      after = new Set(next.stars);
    for (const id of new Set([...before, ...after]))
      if (bookmarkKey(id) && before.has(id) !== after.has(id))
        meta.stars[id] = Math.max(now, (meta.stars[id] ?? 0) + 1);
  }
  for (const field of slots) {
    const value = next[field];
    if (same(value, old[field])) continue;
    // A local-only attempt temporarily occupies the same UI slot. Neither
    // starting nor finishing it should delete a different cloud attempt.
    // Draft keystrokes reuse the same deck. Validate it on change, and always
    // validate the entire payload again at the upload boundary.
    const sameDeck =
      field === 'saved'
        ? next.saved && next.saved.ids === old.saved?.ids
        : next.examAttempt && next.examAttempt.paper === old.examAttempt?.paper;
    if (!(sameDeck && meta.slots[field]) && !shareable(field, value ?? old[field])) {
      delete meta.slots[field];
      if (meta.bases) delete meta.bases[field];
      if (meta.conflicts) meta.conflicts = meta.conflicts.filter((c) => c.field !== field);
      continue;
    }
    meta.slots[field] = Math.max(now, (meta.slots[field] ?? 0) + 1);
  }
}

function acknowledge(meta: SyncMeta, field: Slot, row: Resume) {
  const at = Date.parse(row.updated_at);
  meta.slots[field] = at;
  meta.bases = { ...meta.bases, [field]: { at, device: row.device_label } };
}

export function resolveConflict(data: Journal, meta: SyncMeta, conflict: Conflict, load: boolean) {
  const { field, remote } = conflict;
  // Ignore a button from a superseded prompt after a refresh.
  if (!meta.conflicts?.some((c) => same(c, conflict))) return { data, meta };
  const next = {
    ...meta,
    slots: { ...meta.slots },
    conflicts: meta.conflicts.filter((c) => c.field !== field),
  };
  acknowledge(next, field, remote);
  if (load) return { data: { ...data, [field]: remote.payload_json ?? undefined }, meta: next };
  // Only Keep produces another write, conditional on the reviewed version.
  next.slots[field] = Math.max(
    meta.slots[field] ?? 0,
    Date.parse(remote.updated_at) + 1,
    Date.now(),
  );
  return { data, meta: next };
}

export function mergeStudy(uid: string, local: Journal, meta: SyncMeta, remote: Changes) {
  const data = { ...local };
  const next: SyncMeta = { ...meta, stars: { ...meta.stars }, slots: { ...meta.slots } };
  const changes: Changes = { marks: [], stars: [], slots: [] };
  const marks = new Map(remote.marks.map((m) => [m.card_key, m]));
  for (const id of new Set([...Object.keys(local.marks), ...marks.keys()])) {
    if (!cardKey(id)) continue;
    const m = local.marks[id],
      r = marks.get(id);
    const [tries, right] = meta.attempts[id] ?? [0, 0];
    const [seen, correct] = r?.ack[meta.device] ?? [0, 0];
    const total = Math.max(m?.tries ?? 0, (r?.tries ?? 0) + Math.max(0, tries - seen));
    const hits = Math.min(
      total,
      Math.max(m?.right ?? 0, (r?.right_count ?? 0) + Math.max(0, right - correct)),
    );
    const at = m ? reviewed(m) : -1;
    const other = r ? Date.parse(r.updated_at) : -1;
    const useRemote =
      r &&
      (!m ||
        other > at ||
        (other === at &&
          (r.last_correct === m.last ? Date.parse(r.due_at) <= m.due : !r.last_correct)));
    const best =
      useRemote && r
        ? {
            last: r.last_correct,
            due: Date.parse(r.due_at),
            interval: r.interval_days,
            level: r.level,
          }
        : m;
    const merged = { ...best, tries: total, right: hits };
    if (!same(m, merged)) {
      if (data.marks === local.marks) data.marks = { ...local.marks };
      data.marks[id] = merged;
    }
    if (!r || !useRemote || total !== r.tries || hits !== r.right_count || tries > seen)
      changes.marks.push({
        user_id: uid,
        card_key: id,
        tries: total,
        right_count: hits,
        last_correct: best.last,
        due_at: iso(best.due),
        interval_days: best.interval,
        level: best.level,
        updated_at: iso(Math.max(at, other)),
        client_id: meta.device,
        ack: { ...r?.ack, [meta.device]: [Math.max(tries, seen), Math.max(right, correct)] },
      });
  }

  const stars = new Set(local.stars);
  const bookmarks = new Map(remote.stars.map((b) => [b.target_key, b]));
  for (const id of new Set([...stars, ...Object.keys(meta.stars), ...bookmarks.keys()])) {
    if (!bookmarkKey(id)) continue;
    const b = bookmarks.get(id),
      at = meta.stars[id] ?? 0;
    if (
      b &&
      (Date.parse(b.updated_at) > at ||
        (Date.parse(b.updated_at) === at &&
          (b.deleted_at || stars.has(id) || meta.stars[id] === undefined)))
    ) {
      next.stars[id] = Date.parse(b.updated_at);
      if (b.deleted_at) stars.delete(id);
      else stars.add(id);
    } else {
      next.stars[id] = at;
      changes.stars.push({
        user_id: uid,
        target_key: id,
        target_type: id.startsWith('lesson:') ? 'lesson' : 'card',
        deleted_at: stars.has(id) ? null : iso(at),
        updated_at: iso(at),
      });
    }
  }
  if (stars.size !== local.stars.length || local.stars.some((id) => !stars.has(id)))
    data.stars = [...stars];

  const conflicts: Conflict[] = [];
  for (const field of slots) {
    const value = local[field];
    if (!shareable(field, value)) continue;
    const slot = field === 'saved' ? 'study' : 'exam';
    const r = remote.slots.find((row) => row.slot === slot);
    const at = meta.slots[field] ?? 0;
    const base = meta.bases?.[field];
    if (r) {
      const other = Date.parse(r.updated_at);
      const identical = same(value ?? null, r.payload_json);
      const localEdit = base ? at !== base.at : at > 0 || !!value;
      const remoteEdit = !base || other !== base.at || r.device_label !== base.device;
      const legacyClear = !base && !at && r.payload_json === null;
      if (identical || !localEdit || legacyClear) {
        acknowledge(next, field, r);
        if (!identical) Object.assign(data, { [field]: r.payload_json ?? undefined });
        continue;
      }
      // A prior upload from this device may have succeeded just before a
      // connection loss or a new local edit. Its echo is safe to supersede.
      if (remoteEdit && !(r.device_label === meta.device && other < at)) {
        conflicts.push({ field, remote: r });
        continue;
      }
    }
    if (value || at) {
      const stamp = iso(at || Date.now());
      const row: Resume = {
        user_id: uid,
        slot,
        device_label: meta.device,
        payload_json: value ?? null,
        updated_at: stamp,
        cleared_at: value ? null : stamp,
      };
      changes.slots.push(row);
      acknowledge(next, field, row);
    }
  }
  if (conflicts.length || meta.conflicts) next.conflicts = conflicts;
  return {
    data:
      data.marks === local.marks &&
      data.stars === local.stars &&
      slots.every((field) => data[field] === local[field])
        ? local
        : data,
    meta: same(meta, next) ? meta : next,
    changes,
    conflicts,
  };
}
