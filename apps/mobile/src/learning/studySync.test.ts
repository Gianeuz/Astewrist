import { it, vi, expect, beforeEach, afterEach } from 'vitest';
import { empty } from './journalCore';
import { newMeta, track, type Snapshot, type Changes } from './syncMerge';
import { studySync, type StudyState } from './studySync';

const { rpc, remove, write, subscribe, removeChannel, app, channel } = vi.hoisted(() => ({
  rpc: vi.fn(),
  remove: vi.fn(),
  write: vi.fn(),
  subscribe: vi.fn(),
  removeChannel: vi.fn(),
  app: vi.fn(),
  channel: vi.fn(),
}));
vi.mock('react-native', () => ({ AppState: { addEventListener: app } }));
vi.mock('../services/supabase', () => ({
  getSupabaseClient: () => ({ rpc, channel, removeChannel }),
}));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { setItem: write } }));

const pull = vi.fn(),
  push = vi.fn(),
  on = vi.fn();
const blank = (): Snapshot => ({ revision: 0, marks: [], slots: [], stars: [] });
const engines: ReturnType<typeof studySync>[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  app.mockReturnValue({ remove });
  const stream = { on, subscribe };
  channel.mockReturnValue(stream);
  on.mockReturnValue(stream);
  subscribe.mockReturnValue(stream);
  rpc.mockImplementation((name, params) => ({
    abortSignal: (signal: AbortSignal) =>
      name.endsWith('apply') ? push(params, signal) : pull(params, signal),
  }));
  pull.mockResolvedValue({ data: blank() });
  push.mockResolvedValue({ data: true });
});
afterEach(() => {
  for (const h of engines.splice(0)) h.stop();
  vi.useRealTimers();
  vi.resetAllMocks();
});

function setup(stars: string[] = [], current = () => true) {
  let state: StudyState = { data: { ...empty(), stars }, meta: newMeta() };
  const apply = vi.fn((next: StudyState) => {
    state = next;
  });
  const read = vi.fn(() => state);
  const status = vi.fn();
  const flush = vi.fn(async () => {});
  const h = studySync('a', current, read, apply, status, flush);
  engines.push(h);
  return {
    h,
    read,
    apply,
    status,
    flush,
    edit(stars: string[]) {
      const data = { ...state.data, stars };
      track(state.meta, state.data, data, Date.now());
      state = { ...state, data };
      h.queue();
    },
  };
}

it('never reads, subscribes or persists for guests', async () => {
  const { read } = setup([], () => false);
  await vi.advanceTimersByTimeAsync(61000);
  expect(read).not.toHaveBeenCalled();
  expect(channel).not.toHaveBeenCalled();
  expect(rpc).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});

it('retries transient failures, then aborts outstanding requests and detaches on sign-out', async () => {
  pull.mockRejectedValueOnce(Error('offline'));
  const { status, apply, h } = setup(['lesson:9']);
  await vi.advanceTimersByTimeAsync(800);
  expect(apply).not.toHaveBeenCalled();
  expect(status).toHaveBeenLastCalledWith('offline');
  await vi.advanceTimersByTimeAsync(500);
  expect(push).toHaveBeenCalledOnce();
  expect(apply).toHaveBeenCalledOnce();
  expect(status).toHaveBeenLastCalledWith('synced', expect.any(Number));
  let finish!: (value: unknown) => void;
  pull.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  h.syncNow();
  await vi.advanceTimersByTimeAsync(10);
  h.stop();
  expect(pull.mock.calls[2][1].aborted).toBe(true);
  finish({ data: blank() });
  on.mock.calls[0][2]({ new: { user_id: 'a', revision: 7 } });
  await vi.advanceTimersByTimeAsync(70000);
  expect(remove).toHaveBeenCalledOnce();
  expect(removeChannel).toHaveBeenCalledOnce();
  expect(pull).toHaveBeenCalledTimes(3);
  expect(apply).toHaveBeenCalledOnce();
  expect(write).toHaveBeenCalledOnce();
});

it('coalesces owner revisions, ignores old and foreign events and falls back to periodic pulls', async () => {
  setup();
  await vi.advanceTimersByTimeAsync(1);
  expect(on.mock.calls.map(([, opts]) => opts)).toEqual(
    ['INSERT', 'UPDATE'].map((event) => ({
      event,
      schema: 'public',
      table: 'pabantay_study_versions',
      filter: 'user_id=eq.a',
    })),
  );
  const notify = (user_id: string, revision: number) =>
    on.mock.calls[0][2]({ new: { user_id, revision } });
  notify('b', 1);
  notify('a', 0);
  await vi.advanceTimersByTimeAsync(150);
  expect(pull).toHaveBeenCalledOnce();
  pull.mockResolvedValue({ data: { ...blank(), revision: 2 } });
  notify('a', 1);
  notify('a', 2);
  await vi.advanceTimersByTimeAsync(150);
  expect(pull).toHaveBeenCalledTimes(2);
  notify('a', 2);
  await vi.advanceTimersByTimeAsync(60000);
  expect(pull).toHaveBeenCalledTimes(3);
  app.mock.calls[0][1]('active');
  await vi.advanceTimersByTimeAsync(2);
  subscribe.mock.calls[0][0]('SUBSCRIBED');
  await vi.advanceTimersByTimeAsync(2);
  expect(pull).toHaveBeenCalledTimes(5);
  expect(push).not.toHaveBeenCalled();
});

it('re-pulls after a stale snapshot and retains edits made during a slow upload', async () => {
  let finish!: () => void;
  push.mockResolvedValueOnce({ data: false }).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = () => resolve({ data: true });
      }),
  );
  const { edit, read } = setup(['lesson:4']);
  await vi.advanceTimersByTimeAsync(400);
  expect(push).toHaveBeenCalledTimes(2);
  edit(['lesson:4', 'lesson:8']);
  await vi.advanceTimersByTimeAsync(800);
  expect(write).not.toHaveBeenCalled();
  finish();
  await vi.advanceTimersByTimeAsync(20);
  expect(push).toHaveBeenCalledTimes(3);
  expect(read().data.stars).toEqual(['lesson:4', 'lesson:8']);
  expect(write).toHaveBeenCalledOnce();
});

it('does not advance last success on malformed snapshots, conflicts or failed persistence', async () => {
  const { status, read, flush, h } = setup();
  pull.mockResolvedValueOnce({ data: { ...blank(), stars: [{ user_id: 'b' }] } });
  await vi.advanceTimersByTimeAsync(2);
  expect(status).toHaveBeenLastCalledWith('attention');
  const saved = {
    title: 'Local',
    params: { page: 'daily' },
    ids: ['1|Question'],
    index: 0,
    missed: [],
  };
  read().data.saved = saved;
  pull.mockResolvedValueOnce({
    data: {
      ...blank(),
      slots: [
        {
          user_id: 'a',
          slot: 'study',
          updated_at: new Date().toISOString(),
          cleared_at: null,
          payload_json: { ...saved, title: 'Other' },
          device_label: 'other',
        },
      ],
    },
  });
  h.syncNow();
  await vi.advanceTimersByTimeAsync(2);
  expect(read().meta.conflicts).toHaveLength(1);
  expect(status).toHaveBeenLastCalledWith('attention');
  flush
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(Error('quota'));
  h.syncNow();
  await vi.advanceTimersByTimeAsync(2);
  expect(status).toHaveBeenLastCalledWith('attention');
  expect(write).not.toHaveBeenCalled();
});

it('delivers edits between two active clients in under five seconds without echo writes', async () => {
  let remote = blank();
  pull.mockImplementation(async () => ({ data: remote }));
  push.mockImplementation(
    async ({ expected, changes }: { expected: Snapshot; changes: Changes }) => {
      if (expected !== remote) return { data: false };
      remote = { ...changes, revision: remote.revision + 1 };
      for (const [, opts, notify] of on.mock.calls)
        if (opts.event === 'INSERT') notify({ new: { user_id: 'a', revision: remote.revision } });
      return { data: true };
    },
  );
  const laptop = setup(),
    phone = setup();
  await vi.advanceTimersByTimeAsync(50);
  laptop.edit(['lesson:7']);
  await vi.advanceTimersByTimeAsync(500);
  laptop.edit(['lesson:7', 'lesson:1']);
  await vi.advanceTimersByTimeAsync(740);
  expect(push).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(120);
  expect(phone.read().data.stars).toEqual(['lesson:7', 'lesson:1']);
  await vi.advanceTimersByTimeAsync(3000);
  expect(push).toHaveBeenCalledOnce();
});

it('processes a newer revision that arrives while the cursor is being persisted', async () => {
  write.mockImplementationOnce(async () => {
    pull.mockResolvedValue({ data: { ...blank(), revision: 1 } });
    on.mock.calls[0][2]({ new: { user_id: 'a', revision: 1 } });
  });
  const { status } = setup();
  await vi.advanceTimersByTimeAsync(10);
  expect(pull).toHaveBeenCalledTimes(2);
  expect(status.mock.calls.filter(([value]) => value === 'synced')).toHaveLength(1);
});

it('continues syncing over RPC when Realtime cannot start', async () => {
  channel.mockImplementationOnce(() => {
    throw Error('unavailable');
  });
  const { status } = setup();
  await vi.advanceTimersByTimeAsync(60010);
  expect(pull).toHaveBeenCalledTimes(2);
  expect(status).toHaveBeenLastCalledWith('synced', expect.any(Number));
});
