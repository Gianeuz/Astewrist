import { it, vi, expect, afterEach } from 'vitest';
import { empty } from './journalCore';
import { newMeta } from './syncMerge';
import { studySync } from './studySync';
const { rpc, remove, write } = vi.hoisted(() => ({
  rpc: vi.fn(),
  remove: vi.fn(),
  write: vi.fn(),
}));
vi.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove }) } }));
vi.mock('../services/supabase', () => ({ getSupabaseClient: () => ({ rpc }) }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { setItem: write } }));
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});
it('does not read, upload or persist when the active user is a guest', async () => {
  vi.useFakeTimers();
  const read = vi.fn();
  const handle = studySync('previous', () => false, read, vi.fn());
  await vi.advanceTimersByTimeAsync(61000);
  handle.stop();
  expect(read).not.toHaveBeenCalled();
  expect(rpc).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});
it('retries offline work and aborts outstanding requests on sign-out', async () => {
  vi.useFakeTimers();
  const data = { ...empty(), stars: ['lesson:9'] },
    meta = newMeta(),
    apply = vi.fn();
  const pull = vi
    .fn()
    .mockRejectedValueOnce(Error('offline'))
    .mockResolvedValue({ data: { stars: [], marks: [], slots: [] } });
  const push = vi.fn().mockResolvedValue({ data: true });
  rpc.mockImplementation((name) => ({ abortSignal: name.endsWith('apply') ? push : pull }));
  const engine = studySync(
    'a',
    () => true,
    () => ({ data, meta }),
    apply,
  );
  await vi.advanceTimersByTimeAsync(800);
  expect(apply).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(60000);
  expect(push).toHaveBeenCalledOnce();
  expect(apply).toHaveBeenCalledOnce();
  engine.queue();
  engine.stop();
  expect(push.mock.calls[0][0].aborted).toBe(true);
  await vi.advanceTimersByTimeAsync(70000);
  expect(remove).toHaveBeenCalledOnce();
  expect(pull).toHaveBeenCalledTimes(2);
});
