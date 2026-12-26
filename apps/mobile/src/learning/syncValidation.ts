import { z } from 'zod';
import type { Journal } from './journalCore';
import type { Snapshot, SyncMeta } from './syncMerge';

// Imported cards use -Date.now() as their lesson ID. Checking the key itself
// also protects old counters and tombstones after a deck has been removed.
export const cardKey = (id: string) => /^\d+\|[\s\S]/.test(id);
export const bookmarkKey = (id: string) => cardKey(id) || /^lesson:\d+$/.test(id);
const card = z.string().refine(cardKey);
const count = z.int().nonnegative();
const counts = z.tuple([count, count]).refine(([tries, right]) => right <= tries);
const level = z.enum(['Hard', 'Medium', 'Easy']);
const date = z.string().refine((v) => Date.parse(v) >= 0);
const millis = count.max(8640000000000000);
const text = z.string();
const label = text.min(1);
const bool = z.boolean();

const saved = z
  .strictObject({
    params: z.union([
      z.strictObject({
        course: label,
        lesson: text.optional(),
        mode: z.enum(['quiz', 'cards', 'truth', 'match', 'recall', 'guide']),
        retryMissed: text.optional(),
      }),
      z.strictObject({
        page: z.enum(['daily', 'misses', 'due', 'stars', 'timed']),
        size: text.optional(),
        examLesson: text.optional(),
        examSubject: text.optional(),
      }),
    ]),
    title: text,
    ids: z.array(card).nonempty(),
    index: count,
    missed: z.array(card),
    end: millis.optional(),
    answer: text.optional(),
    draft: text.optional(),
    confidence: level.optional(),
    matched: z.array(card).optional(),
    groups: z.array(z.int().positive()).optional(),
  })
  .refine(
    ({ index, ids, groups, params }) =>
      index < (groups?.length ?? ids.length) &&
      (groups ? groups.reduce((total, n) => total + n, 0) === ids.length : true) &&
      !!groups === ('mode' in params && params.mode === 'match'),
  );

const visual = z
  .strictObject({
    type: z.enum(['mean', 'median', 'range', 'total', 'shortest', 'tree']),
    values: z.array(z.int().min(1).max(99)),
  })
  .refine(({ type, values }) => values.length === (type === 'shortest' || type === 'tree' ? 4 : 5));
const item = z.strictObject({
  kind: z.enum([
    'choice',
    'truth',
    'recall',
    'blank',
    'multiple',
    'match',
    'list',
    'order',
    'essay',
    'numeric',
  ]),
  prompt: text,
  answers: z.array(text).nonempty(),
  wrong: z.array(text),
  clues: z.array(text),
  why: text,
  visual: visual.optional(),
  // Grouped items drop their source ID but keep the course that generated them.
  course: label.refine((course) => course !== 'My notes'),
  source: card.optional(),
});
const exam = z
  .strictObject({
    paper: z.strictObject({
      name: text,
      items: z.array(item).nonempty(),
      minutes: count.max(999),
      target: z.int().min(1).max(100),
      instant: bool,
      shuffle: bool,
    }),
    index: count,
    end: millis.optional(),
    submitted: bool,
    responses: z.array(z.array(text)),
    options: z.array(z.array(text)),
    checked: z.array(bool),
    flags: z.array(bool),
    grades: z.array(bool.nullable()),
  })
  .refine(
    ({ paper, index, responses, options, checked, flags, grades }) =>
      index < paper.items.length &&
      [responses, options, checked, flags, grades].every((a) => a.length === paper.items.length),
  );

const resume = z
  .strictObject({
    user_id: label,
    slot: z.enum(['study', 'exam']),
    device_label: label,
    updated_at: date,
    cleared_at: date.nullable(),
    payload_json: z.unknown(),
  })
  .refine((row) =>
    row.cleared_at !== null
      ? row.payload_json === null
      : (row.slot === 'study' ? saved : exam).safeParse(row.payload_json).success,
  );
const mark = z
  .strictObject({
    user_id: label,
    card_key: card,
    tries: count,
    right_count: count,
    last_correct: bool,
    due_at: date,
    interval_days: count.max(365),
    level,
    updated_at: date,
    ack: z.record(label, counts),
    client_id: label,
  })
  .refine(
    (m) =>
      m.right_count <= m.tries &&
      Object.values(m.ack).every(([tries, right]) => tries <= m.tries && right <= m.right_count),
  );
const bookmark = z
  .strictObject({
    user_id: label,
    target_key: text,
    target_type: z.enum(['card', 'lesson']),
    deleted_at: date.nullable(),
    updated_at: date,
  })
  .refine((b) => bookmarkKey(b.target_key) && (b.target_type === 'card') === cardKey(b.target_key));
const snapshot = z.strictObject({
  revision: count,
  marks: z.array(mark),
  stars: z.array(bookmark),
  slots: z.array(resume),
});

function owned<T extends { user_id: string }>(uid: string, rows: T[], key: (row: T) => string) {
  return rows.every((row) => row.user_id === uid) && new Set(rows.map(key)).size === rows.length;
}

export function isStudySnapshot(uid: string, value: unknown): value is Snapshot {
  const result = snapshot.safeParse(value);
  if (!result.success) return false;
  const { marks, stars, slots } = result.data;
  return (
    owned(uid, marks, (m) => m.card_key) &&
    owned(uid, stars, (b) => b.target_key) &&
    owned(uid, slots, (r) => r.slot)
  );
}

const field = z.enum(['saved', 'examAttempt']);
const meta = z.strictObject({
  device: label,
  attempts: z.record(label, counts),
  stars: z.record(label, millis),
  slots: z.partialRecord(field, millis),
  bases: z.partialRecord(field, z.strictObject({ at: millis, device: label })).optional(),
  conflicts: z
    .array(z.strictObject({ field, remote: resume }))
    .max(2)
    .optional(),
});
export function isSyncMeta(value: unknown, uid?: string): value is SyncMeta {
  const result = meta.safeParse(value);
  if (!result.success) return false;
  const conflicts = result.data.conflicts ?? [];
  return (
    new Set(conflicts.map((c) => c.field)).size === conflicts.length &&
    conflicts.every(
      ({ field, remote }) =>
        (!uid || remote.user_id === uid) && (field === 'saved') === (remote.slot === 'study'),
    )
  );
}

export function shareable(slot: 'saved' | 'examAttempt', value: Journal[typeof slot]) {
  return value === undefined || (slot === 'examAttempt' ? exam : saved).safeParse(value).success;
}
