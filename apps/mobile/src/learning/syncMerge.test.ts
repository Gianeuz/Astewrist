import { it, expect } from 'vitest';
import { defaults, start, type Item } from '../exam/model';
import { empty, type Mark, type Saved } from './journalCore';
import {
  mergeStudy,
  newMeta,
  track,
  resolveConflict,
  isSyncMeta,
  isStudySnapshot,
  type Snapshot,
} from './syncMerge';

const blank: Snapshot = { revision: 0, marks: [], stars: [], slots: [] };
const A = '4|One',
  B = '4|Two',
  C = '4|Three',
  D = 'lesson:4';
const mark: Mark = { tries: 4, right: 3, last: false, due: 610000, level: 'Hard', interval: 0 };
const study: Saved = {
  title: 'Quiz',
  params: { course: 'COSC 90', mode: 'quiz', lesson: '4' },
  index: 0,
  ids: [A, B, C],
  missed: [],
  end: 15000,
};
const item: Item = {
  kind: 'recall',
  prompt: 'A',
  answers: ['B'],
  wrong: [],
  clues: [],
  why: '',
  course: 'My questions',
};
const exam = start({ ...defaults, items: [item], minutes: 1 }, 1000);
const both = { ...empty(), saved: study, examAttempt: exam };
const clone = <T>(obj: T): T => JSON.parse(JSON.stringify(obj));

it('merges legacy maxima, applies offline deltas once after a lost response and favors a mistake on ties', () => {
  const legacy = { ...empty(), marks: { [A]: mark } };
  const remote = mergeStudy(
    'a',
    { ...empty(), marks: { [A]: { ...mark, last: true, due: 10000, tries: 7, right: 4 } } },
    newMeta(),
    blank,
  ).changes;
  const meta = newMeta();
  const first = mergeStudy('a', legacy, meta, remote);
  expect(first.data.marks[A]).toMatchObject({ tries: 7, right: 4, last: false });
  const next = { ...legacy, marks: { [A]: { ...mark, tries: 5, right: 4 } } };
  track(meta, legacy, next, 20);
  const queued = mergeStudy('a', next, meta, remote);
  expect(queued.data.marks[A]).toMatchObject({ tries: 8, right: 5 });
  expect(mergeStudy('a', next, meta, queued.changes).data.marks[A].tries).toBe(8);
});

it('accumulates concurrent answers on both clients once and retains the latest schedule', () => {
  const base = { ...empty(), marks: { [A]: mark } };
  const phone = newMeta(),
    laptop = newMeta();
  const one = { ...base, marks: { [A]: { ...mark, tries: 5, due: 620000 } } };
  const two = {
    ...base,
    marks: { [A]: { ...mark, tries: 5, right: 4, due: 86430000, last: true, interval: 1 } },
  };
  track(phone, base, one, 20000);
  track(laptop, base, two, 30000);
  const first = mergeStudy('a', one, phone, blank);
  const second = mergeStudy('a', two, laptop, first.changes);
  expect(second.data.marks[A]).toEqual({ ...two.marks[A], tries: 6 });
  expect(second.changes.marks[0].ack).toEqual({ [phone.device]: [1, 0], [laptop.device]: [1, 1] });
  const retry = mergeStudy('a', one, clone(phone), second.changes);
  expect(retry.data.marks[A]).toEqual(second.data.marks[A]);
  expect(retry.changes.marks).toEqual([]);
});

it('unions stars and keeps removals and cleared resume slots across reconnects', () => {
  const meta = newMeta();
  const local = { ...empty(), stars: [A, B], saved: study };
  const next = { ...empty(), stars: [B, C] };
  track(meta, local, next, 5);
  const remote = mergeStudy('a', next, meta, blank).changes;
  const result = mergeStudy('a', { ...local, stars: [A, D] }, newMeta(), remote);
  expect(new Set(result.data.stars)).toEqual(new Set([B, C, D]));
  expect(result.data.saved).toBeUndefined();
  expect(result.changes.stars[0].target_type).toBe('lesson');
});

it('keeps the removal on a timestamp tie and allows a later re-add even if the device clock lags', () => {
  const saved = { ...empty(), stars: [A] };
  const left = newMeta(),
    right = newMeta();
  track(left, empty(), saved, 20);
  track(right, saved, empty(), 20);
  const remote = mergeStudy('a', empty(), right, blank).changes;
  const removed = mergeStudy('a', saved, left, remote);
  expect(removed.data.stars).toEqual([]);
  track(removed.meta, removed.data, saved, 10);
  const readded = mergeStudy('a', saved, removed.meta, remote);
  expect(readded.changes.stars[0].deleted_at).toBeNull();
});

it('preserves distinct divergent attempts for explicit choice even when local time is newer', () => {
  const local = newMeta(),
    remote = newMeta();
  const edited = {
    ...both,
    saved: { ...study, draft: 'hello' },
    examAttempt: { ...exam, responses: [['world']] },
  };
  track(local, empty(), both, 40);
  track(remote, empty(), edited, 20);
  const other = mergeStudy('a', edited, remote, blank).changes;
  const result = mergeStudy('a', both, local, other);
  expect(result.conflicts.map((c) => c.field)).toEqual(['saved', 'examAttempt']);
  expect(result.data).toBe(both);
  expect(result.changes.slots).toEqual([]);
  const restored = clone(result.meta);
  expect(isSyncMeta(restored, 'a')).toBe(true);
  expect(isSyncMeta(restored, 'b')).toBe(false);
  const adopt = resolveConflict(both, restored, result.conflicts[0], true);
  expect(adopt.data.saved).toEqual(edited.saved);
  expect(adopt.meta.slots.saved).toEqual(20);
  expect(adopt.meta.conflicts).toEqual(result.conflicts.slice(1));
  const keep = resolveConflict(adopt.data, adopt.meta, result.conflicts[1], false);
  const resolved = mergeStudy('a', keep.data, keep.meta, other);
  expect(resolved.changes.slots.map((r) => r.slot)).toEqual(['exam']);
  expect(resolved.conflicts).toEqual([]);
  expect(resolved.data.examAttempt?.end).toBe(61000);
});

it('auto-loads clean cloud changes and completions without republishing or changing deadlines', () => {
  const a = mergeStudy('a', both, newMeta(), blank);
  const b = mergeStudy('a', empty(), newMeta(), a.changes);
  expect(b.data).toEqual(both);
  const edited = { ...both, saved: { ...study, index: 1 }, examAttempt: undefined };
  track(a.meta, both, edited, 10);
  const next = mergeStudy('a', edited, a.meta, a.changes);
  const clean = mergeStudy('a', b.data, b.meta, next.changes);
  expect(clean.data).toEqual(edited);
  expect(clean.conflicts).toEqual([]);
  expect(clean.changes.slots).toEqual([]);
  expect(clean.data.saved?.end).toBe(15000);
});

it('rechecks a conflict decision when a third edit arrives and rejects stale buttons', () => {
  const a = mergeStudy('a', both, newMeta(), blank);
  const b = mergeStudy('a', empty(), newMeta(), a.changes);
  const edit = { ...both, saved: { ...study, draft: 'mine' } };
  track(b.meta, both, edit, 20);
  track(a.meta, both, empty(), 10);
  const cleared = mergeStudy('a', empty(), a.meta, a.changes);
  const choice = mergeStudy('a', edit, b.meta, cleared.changes);
  expect(choice.conflicts[0].remote.cleared_at).toBeTruthy();
  const keep = resolveConflict(choice.data, choice.meta, choice.conflicts[0], false);
  const newRemote = { ...both, saved: { ...study, draft: 'third' } };
  track(cleared.meta, empty(), newRemote, 15);
  const again = mergeStudy('a', newRemote, cleared.meta, cleared.changes);
  const conflict = mergeStudy('a', keep.data, keep.meta, again.changes);
  expect(conflict.conflicts[0].remote.payload_json).toEqual(newRemote.saved);
  expect(conflict.changes.slots).toEqual([]);
  expect(resolveConflict(conflict.data, conflict.meta, choice.conflicts[0], true).data).toBe(
    conflict.data,
  );
});

it('ignores identical saves with reordered jsonb keys and avoids replacing unchanged journal references', () => {
  const data = { ...both, stars: [A], marks: { [A]: mark } };
  const a = mergeStudy('a', data, newMeta(), blank);
  const b = mergeStudy('a', data, newMeta(), clone(a.changes));
  const same = {
    ...data,
    saved: { draft: undefined, ...study, params: { mode: 'quiz', lesson: '4', course: 'COSC 90' } },
  };
  const before = clone(b.meta);
  track(b.meta, data, same, Date.now() + 1000);
  expect(b.meta).toEqual(before);
  const repeat = mergeStudy('a', same, b.meta, clone(a.changes));
  expect(repeat.conflicts).toEqual([]);
  expect(repeat.data).toBe(same);
  expect(repeat.meta).toBe(b.meta);
  expect(repeat.changes).toEqual({ stars: [], slots: [], marks: [] });
});

it('does not prompt for a previous upload from this device if edited during a lost response', () => {
  const meta = newMeta();
  track(meta, empty(), both, 1);
  const sent = mergeStudy('a', both, meta, blank);
  const newer = { ...both, saved: { ...study, index: 1 } };
  track(meta, both, newer, 2);
  const retry = mergeStudy('a', newer, meta, sent.changes);
  expect(retry.conflicts).toHaveLength(0);
  expect(retry.changes.slots[0].payload_json).toEqual(newer.saved);
});

it('never uploads imported marks, removed bookmark keys, mixed sessions or grouped imported exam items', () => {
  const imported = '-100|private prompt';
  const local = {
    ...empty(),
    stars: [A, imported],
    marks: { [imported]: mark },
    saved: { ...study, ids: [A, imported] },
    examAttempt: start({
      ...defaults,
      items: [item, { ...item, course: 'My notes', prompt: 'private prompt' }],
    }),
  };
  const meta = newMeta();
  track(meta, empty(), local, 1);
  expect(meta.stars[imported]).toBeUndefined();
  expect(meta.attempts[imported]).toBeUndefined();
  // Simulate legacy metadata that tracked a deleted deck before this update.
  meta.stars[imported] = 5;
  const upload = mergeStudy('a', local, meta, blank);
  expect(upload.changes.stars.map((r) => r.target_key)).toEqual([A]);
  expect(upload.changes.slots).toHaveLength(0);
  expect(JSON.stringify(upload.changes)).not.toContain('private');
  const cloud = mergeStudy('a', both, newMeta(), blank);
  const blocked = mergeStudy('a', local, meta, cloud.changes);
  expect(blocked.data).toBe(local);
  track(meta, local, empty(), 2);
  const cleared = mergeStudy('a', empty(), meta, cloud.changes);
  expect(cleared.data.saved).toEqual(study);
  expect(cleared.data.examAttempt).toEqual(exam);
  expect(cleared.changes.slots).toHaveLength(0);
  expect(JSON.stringify(cleared.changes)).not.toContain('private');
});

it('validates owner, counters, dates, slot shape, content eligibility and duplicate rows before use', () => {
  const data = { ...both, stars: [A, D], marks: { [A]: mark } };
  const payload = { ...mergeStudy('a', data, newMeta(), blank).changes, revision: 1 };
  expect(isStudySnapshot('a', clone(payload))).toBe(true);
  expect(isStudySnapshot('b', payload)).toBe(false);
  expect(isStudySnapshot('a', { ...payload, revision: undefined })).toBe(false);
  const [m] = payload.marks;
  const [s, e] = payload.slots;
  for (const bad of [
    { marks: [m, m] },
    { marks: [{ ...m, due_at: 'bad' }] },
    { marks: [{ ...m, ack: { device: [1, 2] } }] },
    { stars: [{ ...payload.stars[0], target_key: '-2|private' }] },
    { slots: [{ ...s, payload_json: { ...study, index: 3 } }] },
    { slots: [{ ...s, payload_json: { ...study, missed: ['-1|private'] } }] },
    { slots: [{ ...s, payload_json: { ...study, params: { page: 'custom' } } }] },
    { slots: [{ ...e, payload_json: { ...exam, flags: [] } }] },
    {
      slots: [
        {
          ...e,
          payload_json: {
            ...exam,
            paper: { ...exam.paper, items: [{ ...item, source: '-1|private' }] },
          },
        },
      ],
    },
  ])
    expect(isStudySnapshot('a', { ...payload, ...bad })).toBe(false);
  expect(isSyncMeta(newMeta())).toBe(true);
  expect(isSyncMeta({ ...newMeta(), attempts: { [A]: [1, 2] } })).toBe(false);
});

it('round-trips matching sets and a timed mock exam without changing the active index or deadline', () => {
  const attempts: Saved[] = [
    {
      ...study,
      params: { ...study.params, mode: 'match' },
      groups: [2, 1],
      matched: [A, B],
      index: 1,
    },
    {
      ...study,
      params: { page: 'timed', size: '3', examSubject: 'COSC 90' },
      index: 2,
      missed: [A],
      draft: 'C',
    },
  ];
  for (const saved of attempts) {
    const local = { ...empty(), saved };
    const wire = clone({ ...mergeStudy('a', local, newMeta(), blank).changes, revision: 1 });
    expect(isStudySnapshot('a', wire)).toBe(true);
    expect(mergeStudy('a', empty(), newMeta(), wire).data.saved).toEqual(saved);
  }
});

it('keeps optional legacy metadata compatible while tracking edits with the network disabled', () => {
  const meta = { device: 'legacy', attempts: {}, stars: {}, slots: {} };
  const previous = { ...empty(), saved: study, stars: [A] };
  const next = { ...empty(), stars: [B], marks: { [A]: { ...mark, tries: 1, right: 0 } } };
  track(meta, previous, next, 1000);
  expect(isSyncMeta(clone(meta))).toBe(true);
  const result = mergeStudy('a', next, clone(meta), blank);
  expect(result.changes.slots[0].cleared_at).not.toBeNull();
  expect(result.changes.stars.find((s) => s.target_key === A)?.deleted_at).not.toBeNull();
  expect(result.changes.marks[0].ack).toEqual({ legacy: [1, 0] });
});
