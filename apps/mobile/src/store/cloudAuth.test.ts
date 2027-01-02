import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  type CloudSnapshot,
  ensureCloudProfile,
  fetchCloudSnapshot,
  getSupabaseClient,
  subscribeToAstewristRealtime,
} from '../services/supabase';
import { useAstewristStore } from './useAstewristStore';

vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: vi.fn() },
}));
vi.mock('../services/haptics', () => ({ stopLocalAlertOutput: vi.fn() }));
vi.mock('../services/supabase', () => ({
  isSupabaseConfigured: () => true,
  recoveryPage: false,
  getSupabaseClient: vi.fn(),
  ensureCloudProfile: vi.fn(),
  fetchCloudSnapshot: vi.fn(),
  subscribeToAstewristRealtime: vi.fn(),
}));

const get = useAstewristStore.getState;
const snapshot = vi.mocked(fetchCloudSnapshot);
const subscribe = vi.mocked(subscribeToAstewristRealtime);
const signOut = vi.fn();
const signInWithPassword = vi.fn();
const signUp = vi.fn();
const unsubscribe = vi.fn();
const student = (id: string) => ({ id, email: id + '@cvsu.edu.ph', email_confirmed_at: 'ok' });
type Session = { user: ReturnType<typeof student> };
let notify: (event: string, session: Session | null) => void;
let dispose: () => void;

const data = (id: string): CloudSnapshot => ({
  profile: null,
  logs: [{ id, title: id, subtitle: '', category: 'jobs', severity: 'info', createdAtMs: 1 }],
  cliHosts: [{ id, label: id, tokenPrefix: '', lastUsedAt: null, createdAt: '2026-01-01' }],
});

async function enter(id: string) {
  notify('SIGNED_IN', { user: student(id) });
  await vi.advanceTimersByTimeAsync(0);
}

beforeEach(() => {
  vi.useFakeTimers();
  useAstewristStore.setState(useAstewristStore.getInitialState(), true);
  vi.mocked(AsyncStorage.getItem).mockResolvedValue(null);
  snapshot.mockImplementation(async (uid) => data(uid));
  subscribe.mockReturnValue(unsubscribe);
  signOut.mockResolvedValue({ error: null });
  vi.mocked(getSupabaseClient).mockReturnValue({
    auth: {
      onAuthStateChange: (callback: typeof notify) => {
        notify = callback;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
      signOut, signInWithPassword, signUp,
    },
  } as unknown as ReturnType<typeof getSupabaseClient>);
  dispose = get().initCloudAuth();
});

afterEach(() => {
  dispose();
  vi.resetAllMocks();
  vi.useRealTimers();
});

it('does not attach a student after sign-out during the onboarding read', async () => {
  const old = Promise.withResolvers<string | null>();
  vi.mocked(AsyncStorage.getItem).mockReturnValueOnce(old.promise);
  await enter('first');
  notify('SIGNED_OUT', null);
  old.resolve('1');
  await vi.advanceTimersByTimeAsync(0);
  expect(get()).toMatchObject({ authReady: true, cloudUserId: null, hasCompletedOnboarding: false });
  expect(ensureCloudProfile).not.toHaveBeenCalled();
  expect(subscribe).not.toHaveBeenCalled();
});

it('drops student data when the same user no longer has a verified address', async () => {
  await enter('first');
  const previous = subscribe.mock.calls[0][1];
  notify('USER_UPDATED', { user: { ...student('first'), email_confirmed_at: '' } });
  previous.onRemoteLogInserted(data('obsolete').logs[0]);
  expect(unsubscribe).toHaveBeenCalledOnce();
  expect(get()).toMatchObject({
    cloudUserId: null,
    cloudEmail: null,
    activityLogs: [],
    pairedCliHosts: [],
    cloudStatus: 'offline_demo',
  });
  expect(get().cloudError).toBeTruthy();
});

it.each(['first', 'second'])(
  'ignores the previous snapshot after returning as %s',
  async (id) => {
    const old = Promise.withResolvers<CloudSnapshot>();
    snapshot.mockReturnValueOnce(old.promise);
    await enter('first');
    expect(get().loadingSnapshot).toBe(true);
    notify('SIGNED_OUT', null);
    await enter(id);
    old.resolve(data('obsolete'));
    await vi.advanceTimersByTimeAsync(0);
    expect(get()).toMatchObject({
      cloudUserId: id,
      cloudStatus: 'connected',
      activityLogs: data(id).logs,
      pairedCliHosts: data(id).cliHosts,
    });
    expect(subscribe).toHaveBeenCalledOnce();
    expect(unsubscribe).not.toHaveBeenCalled();
  },
);

it('keeps the current stream on token refresh but drops queued events from a prior login', async () => {
  await enter('first');
  const previous = subscribe.mock.calls[0][1];
  notify('SIGNED_OUT', null);
  await enter('first');
  notify('TOKEN_REFRESHED', { user: student('first') });
  const active = subscribe.mock.calls[1][1];
  active.onStatusChange?.('SUBSCRIBED');
  active.onRemoteLogInserted(data('fresh').logs[0]);
  previous.onStatusChange?.('CLOSED');
  previous.onRemoteLogInserted(data('obsolete').logs[0]);
  expect(get().realtimeStatus).toBe('SUBSCRIBED');
  expect(get().activityLogs.map((item) => item.id)).toEqual(['fresh', 'first']);
  expect(subscribe).toHaveBeenCalledTimes(2);
  expect(unsubscribe).toHaveBeenCalledOnce();
});

it('disposes in-flight account setup and reconnects when the app mounts again', async () => {
  const old = Promise.withResolvers<void>();
  vi.mocked(ensureCloudProfile).mockReturnValueOnce(old.promise);
  await enter('first');
  dispose();
  old.resolve();
  await vi.advanceTimersByTimeAsync(0);
  expect(snapshot).not.toHaveBeenCalled();
  expect(subscribe).not.toHaveBeenCalled();
  dispose = get().initCloudAuth();
  await enter('first');
  expect(get()).toMatchObject({ loadingSnapshot: false, cloudStatus: 'connected' });
  expect(subscribe).toHaveBeenCalledOnce();
});

it('does not reset a newer login when a previous sign-out resolves late', async () => {
  await enter('first');
  const old = Promise.withResolvers<{ error: null }>();
  signOut.mockReturnValueOnce(old.promise);
  const pending = get().signOutCloud();
  notify('SIGNED_OUT', null);
  await enter('first');
  old.resolve({ error: null });
  await pending;
  expect(get()).toMatchObject({ cloudUserId: 'first', cloudStatus: 'connected', cloudError: null });
});

it.each(['en', 'fil'] as const)('explains failed local sign-out in %s and allows retry', async (locale) => {
  await enter('first');
  get().setLocale(locale);
  const cause = new Error('private server diagnostics');
  if (locale === 'en') signOut.mockRejectedValueOnce(cause);
  else signOut.mockResolvedValueOnce({ error: cause });
  await get().signOutCloud();
  expect(get().cloudUserId).toBe('first');
  expect(get().cloudError).toMatch(locale === 'fil' ? /subukan/i : /try again/i);
  expect(get().cloudError).not.toContain(cause.message);
  await get().signOutCloud();
  expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  expect(get()).toMatchObject({ cloudUserId: null, cloudError: null, activityLogs: [] });
});

it('shows actionable account errors without rendering raw provider messages', async () => {
  const email = student('new').email;
  const error = { status: 400, code: 'invalid_credentials', message: 'internal database detail' };
  signInWithPassword.mockResolvedValueOnce({ error });
  await get().signInCloud(email, 'example');
  expect(get().cloudError).toBe('Unable to sign in. Check your email and password.');
  signUp.mockResolvedValueOnce({ error: { ...error, code: 'weak_password' } });
  await get().signUpCloud(email, 'example');
  expect(get().cloudError).toContain('stronger password');
  signUp.mockResolvedValueOnce({ error: { ...error, status: 429 } });
  await get().signUpCloud(email, 'example');
  expect(get().cloudError).toContain('wait a minute');
  expect(get().cloudStatus).toBe('offline_demo');
});

it('unblocks authReady after 2500ms if initial session refresh stalls, and still attaches late sign-in', async () => {
  expect(get().authReady).toBe(false);
  await vi.advanceTimersByTimeAsync(2500);
  expect(get().authReady).toBe(true);
  expect(get().cloudStatus).toBe('offline_demo');

  await enter('late');
  expect(get().cloudUserId).toBe('late');
  expect(get().cloudStatus).toBe('connected');
});
