import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { empty, type Journal } from './journalCore';
import { openJournal } from './journalStorage';
import { mergeStudy } from './syncMerge';

const { getItem, setItem } = vi.hoisted(() => ({ getItem: vi.fn(), setItem: vi.fn() }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem, setItem } }));
const records = new Map<string, string>();
const key = 'pabantay:study:v1:a';
const edit = (old: Journal) => {
  const id = '1|Question';
  const mark = {
    tries: (old.marks[id]?.tries ?? 0) + 1,
    right: 0,
    due: 600001,
    last: false,
    level: 'Hard' as const,
    interval: 0,
  };
  return { marks: { ...old.marks, [id]: mark } };
};

beforeEach(() => {
  getItem.mockImplementation(async (k) => records.get(k) ?? null);
  setItem.mockImplementation(async (k, value) => {
    records.set(k, value);
  });
});
afterEach(() => {
  records.clear();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

it('restores legacy journals, preserves private fields and tracks work even before cloud activation', async () => {
  const legacy = { ...empty(), goal: 120, tasks: [{ title: 'My task' }], stars: ['lesson:4'] };
  records.set(key, JSON.stringify(legacy));
  const disk = await openJournal('a', vi.fn(), vi.fn());
  expect(setItem).not.toHaveBeenCalled();
  disk.update(edit);
  disk.update(() => ({ stars: [] }));
  await disk.flush();
  disk.close();
  const restored = await openJournal('a', vi.fn(), vi.fn());
  expect(restored.read().data).toMatchObject({ goal: 120, tasks: legacy.tasks, stars: [] });
  expect(restored.read().meta.attempts['1|Question']).toEqual([1, 0]);
  expect(restored.read().meta.stars['lesson:4']).toBeGreaterThan(0);
  const other = await openJournal('b', vi.fn(), vi.fn());
  expect(other.read().data).toEqual(empty());
  expect(other.read().meta.device).not.toBe(restored.read().meta.device);
});

it('serializes stale browser tabs and rebases local answers under the same device ID', async () => {
  let last = Promise.resolve();
  const request = vi.fn((_key, work) => (last = last.then(work)));
  const web = {
    document: {},
    navigator: { locks: { request } },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('window', web);
  const a = await openJournal('a', vi.fn(), vi.fn());
  const b = await openJournal('a', vi.fn(), vi.fn());
  a.update(edit);
  b.update(edit);
  await Promise.all([a.flush(), b.flush()]);
  expect(request).toHaveBeenCalledTimes(2);
  expect(b.read().meta.device).toBe(a.read().meta.device);
  expect(b.read().meta.attempts['1|Question']).toEqual([2, 0]);
  expect(JSON.parse(records.get(key)!).marks['1|Question'].tries).toBe(2);
  const stale = a.read();
  a.apply(
    mergeStudy('a', stale.data, stale.meta, {
      marks: [],
      slots: [],
      stars: [
        {
          user_id: 'a',
          target_key: 'lesson:1',
          target_type: 'lesson',
          updated_at: new Date().toISOString(),
          deleted_at: null,
        },
      ],
    }),
  );
  await a.flush();
  expect(a.read()).toEqual(b.read());
  a.close();
  b.close();
  expect(web.removeEventListener).toHaveBeenCalledTimes(2);
});

it('retains a failed local write for retry without double counting the edit', async () => {
  const fail = vi.fn();
  const disk = await openJournal('a', vi.fn(), fail);
  setItem.mockRejectedValueOnce(Error('quota'));
  disk.update(edit);
  await expect(disk.flush()).rejects.toThrow('persist');
  expect(fail).toHaveBeenCalledWith(true);
  await disk.flush();
  expect(fail).toHaveBeenLastCalledWith(false);
  expect(JSON.parse(records.get(key)!)._studySync.attempts['1|Question']).toEqual([1, 0]);
});

it('leaves corrupt local journals intact and avoids writes when nothing changed', async () => {
  records.set(key, JSON.stringify({ ...empty(), _studySync: { device: 'unknown' } }));
  await expect(openJournal('a', vi.fn(), vi.fn())).rejects.toThrow('Invalid study journal');
  const other = await openJournal('b', vi.fn(), vi.fn());
  other.apply(other.read());
  await other.flush();
  expect(setItem).not.toHaveBeenCalled();
});

it('preserves an exam edit guarded by identity when a different tab changes a bookmark', async () => {
  vi.stubGlobal('window', {
    document: {},
    navigator: {},
    addEventListener() {},
    removeEventListener() {},
  });
  const legacy = { ...empty(), examAttempt: { paper: { name: 'Test' }, responses: [[]] } };
  records.set(key, JSON.stringify(legacy));
  const disk = await openJournal('a', vi.fn(), vi.fn());
  const attempt = disk.read().data.examAttempt!;
  records.set(key, JSON.stringify({ ...legacy, stars: ['lesson:1'] }));
  disk.update((old) =>
    old.examAttempt === attempt ? { examAttempt: { ...attempt, responses: [['Answer']] } } : {},
  );
  await disk.flush();
  expect(disk.read().data.examAttempt?.responses).toEqual([['Answer']]);
  expect(disk.read().data.stars).toEqual(['lesson:1']);
  disk.close();
});

it('does not overwrite a replacement practice deck with a late save from a stale tab', async () => {
  vi.stubGlobal('window', {
    document: {},
    navigator: {},
    addEventListener() {},
    removeEventListener() {},
  });
  const saved = { title: 'Earlier', ids: ['1|Q'], missed: [], index: 0, params: { page: 'daily' } };
  records.set(key, JSON.stringify({ ...empty(), saved }));
  const disk = await openJournal('a', vi.fn(), vi.fn());
  records.set(key, JSON.stringify({ ...empty(), saved: { ...saved, title: 'Newer' } }));
  disk.update(() => ({ saved: undefined }));
  await disk.flush();
  expect(disk.read().data.saved?.title).toBe('Newer');
  disk.close();
});
