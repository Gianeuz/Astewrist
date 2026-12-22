import { it, expect } from 'vitest';
import { empty, type Mark } from './journalCore';
import { mergeStudy, newMeta, track, type Snapshot } from './syncMerge';
const blank: Snapshot = { marks: [], stars: [], slots: [] };
const mark: Mark = { tries: 4, right: 3, last: false, due: 610000, level: 'Hard', interval: 0 };
it('merges legacy maxima, applies offline deltas once after a lost response and favors a mistake on ties', () => {
  const legacy = { ...empty(), marks: { a: mark } };
  const remote = mergeStudy(
    'a',
    { ...empty(), marks: { a: { ...mark, last: true, due: 10000, tries: 7, right: 4 } } },
    newMeta(),
    blank,
  ).changes;
  const meta = newMeta();
  const first = mergeStudy('a', legacy, meta, remote);
  expect(first.data.marks.a).toMatchObject({ tries: 7, right: 4, last: false });
  const next = { ...legacy, marks: { a: { ...mark, tries: 5, right: 4 } } };
  track(meta, legacy, next, 20);
  const queued = mergeStudy('a', next, meta, remote);
  expect(queued.data.marks.a).toMatchObject({ tries: 8, right: 5 });
  expect(mergeStudy('a', next, meta, queued.changes).data.marks.a.tries).toBe(8);
});
it('unions stars and keeps removals and cleared resume slots across reconnects', () => {
  const meta = newMeta();
  const local = {
    ...empty(),
    stars: ['a', 'b'],
    saved: { title: 'local', params: {}, index: 0, ids: ['a'], missed: [] },
  };
  const next = { ...empty(), stars: ['b', 'c'] };
  track(meta, local, next, 5);
  const remote = mergeStudy('a', next, meta, blank).changes;
  const result = mergeStudy('a', { ...local, stars: ['a', 'd'] }, newMeta(), remote);
  expect(result.data.stars.sort()).toEqual(['b', 'c', 'd']);
  expect(result.data.saved).toBeUndefined();
});
it('preserves distinct unfinished attempts for explicit choice', () => {
  const saved = { title: 'local', params: {}, index: 0, ids: ['a'], missed: [] };
  const remote = mergeStudy(
    'a',
    { ...empty(), saved: { ...saved, title: 'remote' } },
    newMeta(),
    blank,
  ).changes;
  const result = mergeStudy('a', { ...empty(), saved }, newMeta(), remote);
  expect(result.conflict?.field).toBe('saved');
  expect(result.data.saved).toBe(saved);
  expect(result.changes.slots).toEqual([]);
});
