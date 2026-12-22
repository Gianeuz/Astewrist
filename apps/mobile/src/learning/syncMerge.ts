import { key, type Journal, type Mark } from './journalCore';
type Slot = 'saved' | 'examAttempt';
const slots = ['saved', 'examAttempt'] as const;
type Counts = [number, number];
export type SyncMeta = {
  device: string;
  // Cumulative per-device counters survive lost responses and process restarts.
  attempts: Record<string, Counts>;
  stars: Record<string, number>;
  slots: Partial<Record<Slot, number>>;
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
  target_type: string;
  deleted_at: string | null;
  updated_at: string;
};
type Resume = {
  user_id: string;
  slot: 'study' | 'exam';
  payload_json: Journal[Slot] | null;
  device_label: string;
  updated_at: string;
  cleared_at: string | null;
};
export type Snapshot = { marks: RemoteMark[]; stars: Bookmark[]; slots: Resume[] };
export type Conflict = { field: Slot; remote: Resume };
export const newMeta = (): SyncMeta => ({
  device: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
  attempts: {},
  stars: {},
  slots: {},
});
const iso = (at: number) => new Date(at).toISOString();
const reviewed = (m: Mark) => Math.max(0, m.due - (m.last ? m.interval * 86400000 : 600000));
export function track(meta: SyncMeta, old: Journal, next: Journal, now: number) {
  if (old.marks !== next.marks)
    for (const [id, m] of Object.entries(next.marks)) {
      const prev = old.marks[id];
      if (prev === m) continue;
      const [tries, right] = meta.attempts[id] ?? [0, 0];
      meta.attempts[id] = [
        tries + Math.max(0, m.tries - (prev?.tries ?? 0)),
        right + Math.max(0, m.right - (prev?.right ?? 0)),
      ];
    }
  if (old.stars !== next.stars)
    for (const id of new Set([...old.stars, ...next.stars]))
      if (old.stars.includes(id) !== next.stars.includes(id))
        meta.stars[id] = Math.max(now, (meta.stars[id] ?? 0) + 1);
  for (const field of slots)
    if (old[field] !== next[field]) meta.slots[field] = Math.max(now, (meta.slots[field] ?? 0) + 1);
}
export function mergeStudy(uid: string, local: Journal, meta: SyncMeta, remote: Snapshot) {
  const data = { ...local, marks: { ...local.marks } };
  const next = { ...meta, stars: { ...meta.stars }, slots: { ...meta.slots } };
  const changes: Snapshot = { marks: [], stars: [], slots: [] };
  const hidden = new Set(local.custom.map(key));
  const marks = new Map(remote.marks.map((m) => [m.card_key, m]));
  for (const id of new Set([...Object.keys(local.marks), ...marks.keys()])) {
    if (hidden.has(id)) continue;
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
      (other > at ||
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
    data.marks[id] = { ...best, tries: total, right: hits };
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
        ack: { ...r?.ack, [meta.device]: [tries, right] },
      });
  }
  const stars = new Set(local.stars);
  const bookmarks = new Map(remote.stars.map((b) => [b.target_key, b]));
  for (const id of new Set([...stars, ...Object.keys(meta.stars), ...bookmarks.keys()])) {
    if (hidden.has(id)) continue;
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
    } else
      changes.stars.push({
        user_id: uid,
        target_key: id,
        target_type: id.startsWith('lesson:') ? 'lesson' : 'card',
        deleted_at: stars.has(id) ? null : iso(at),
        updated_at: iso(at),
      });
  }
  data.stars = [...stars];
  let conflict: Conflict | undefined;
  for (const field of slots) {
    const slot = field === 'saved' ? 'study' : 'exam';
    const r = remote.slots.find((row) => row.slot === slot);
    const at = meta.slots[field] ?? 0;
    const value = local[field];
    if (field === 'saved' && local.saved?.ids.some((id) => hidden.has(id))) continue;
    if (r && Date.parse(r.updated_at) >= at) {
      if (
        value &&
        r.payload_json &&
        r.device_label !== meta.device &&
        Date.parse(r.updated_at) > at
      ) {
        conflict ??= { field, remote: r };
        continue;
      }
      next.slots[field] = Date.parse(r.updated_at);
      Object.assign(data, { [field]: r.payload_json ?? undefined });
    } else if (value || at) {
      // Seed legacy attempts once with a real timestamp.
      const stamp = iso(at || Date.now());
      next.slots[field] = Date.parse(stamp);
      changes.slots.push({
        user_id: uid,
        slot,
        device_label: meta.device,
        payload_json: value ?? null,
        updated_at: stamp,
        cleared_at: value ? null : stamp,
      });
    }
  }
  return { data, meta: next, changes, conflict };
}
