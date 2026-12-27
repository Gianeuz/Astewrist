import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createLiveCliPairingCode,
  getSupabaseClient,
  revokeCliHostToken,
  sendCloudTestJobEvent,
  subscribeToAstewristRealtime,
} from '../services/supabase';
import { validPairingCode } from './cloudSyncSlice';
import { useAstewristStore } from './useAstewristStore';

vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: async () => null },
}));
vi.mock('../services/haptics', () => ({ stopLocalAlertOutput: vi.fn() }));
vi.mock('../services/supabase', () => ({
  isSupabaseConfigured: () => true,
  recoveryPage: false,
  getSupabaseClient: vi.fn(() => null),
  ensureCloudProfile: vi.fn(),
  fetchCloudSnapshot: async () => ({ profile: null, logs: [], cliHosts: [] }),
  subscribeToAstewristRealtime: vi.fn(() => () => {}),
  createLiveCliPairingCode: vi.fn(),
  revokeCliHostToken: vi.fn(),
  sendCloudTestJobEvent: vi.fn(),
}));

const get = useAstewristStore.getState;
const mint = vi.mocked(createLiveCliPairingCode);
const live = (code: string) => ({ code, expiresAt: new Date(Date.now() + 600_000).toISOString() });

describe('on-demand laptop pairing', () => {
  beforeEach(() => {
    useAstewristStore.setState(useAstewristStore.getInitialState(), true);
    mint.mockReset().mockResolvedValue(live('123456'));
  });

  it('keeps the laptop visible after a failed revoke and removes it only on confirmation', async () => {
    const host = { id: 'one', label: 'Laptop', createdAt: '', lastUsedAt: null, tokenPrefix: '' };
    const hosts = [host, { ...host, id: 'two' }];
    useAstewristStore.setState({ cloudUserId: 'student', pairedCliHosts: hosts, locale: 'en' });
    vi.mocked(revokeCliHostToken).mockRejectedValueOnce(new Error('internal message'));
    await get().revokeCliHost(host.id);
    expect(get().pairedCliHosts).toEqual(hosts);
    expect(get().cloudError).toMatch(/^Could not confirm/);
    expect(get().cloudError).not.toContain('internal message');
    expect(get().lastToastMessage).toBeNull();

    vi.mocked(revokeCliHostToken).mockResolvedValueOnce(undefined);
    await get().revokeCliHost(host.id);
    expect(get().pairedCliHosts).toEqual([hosts[1]]);
    expect(get().cloudError).toBeNull();
    expect(get().lastToastMessage).toContain('revoked');
  });

  it('does not carry a delayed laptop action result across sign-out', async () => {
    useAstewristStore.setState({ cloudUserId: 'student' });
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => { finish = resolve; });
    vi.mocked(revokeCliHostToken).mockReturnValueOnce(pending);
    vi.mocked(sendCloudTestJobEvent).mockReturnValueOnce(pending);
    const jobs = [get().revokeCliHost('one'), get().testCloudJobRoundtrip()];
    await get().signOutCloud();
    useAstewristStore.setState({ cloudUserId: 'student', lastToastMessage: null });
    finish();
    await Promise.all(jobs);
    expect(get().lastToastMessage).toBeNull();
  });

  it('skips guests and connects restored accounts to realtime without minting a code', async () => {
    get().continueAsGuest();
    await get().regenerateCliPairingCode('open');
    vi.mocked(getSupabaseClient).mockReturnValueOnce({
      auth: {
        onAuthStateChange: (notify: Function) => {
          notify('INITIAL_SESSION', {
            user: { id: 'student', email: 'test@cvsu.edu.ph', email_confirmed_at: 'ok' },
          });
          return { data: { subscription: { unsubscribe: vi.fn() } } };
        },
      },
    } as unknown as ReturnType<typeof getSupabaseClient>);
    const off = get().initCloudAuth();
    try {
      await vi.waitFor(() => expect(get().cloudStatus).toBe('connected'));
      expect(subscribeToAstewristRealtime).toHaveBeenCalledWith('student', expect.anything());
      expect(mint).not.toHaveBeenCalled();
      expect(get().loadingPairingCode).toBe(false);
    } finally {
      off();
    }
  });

  it('deduplicates concurrent opens, reuses a valid code, and permits manual refresh', async () => {
    useAstewristStore.setState({ cloudUserId: 'student' });
    const refresh = get().regenerateCliPairingCode;
    await Promise.all([refresh('open'), refresh('open')]);
    await refresh('open');
    expect(mint).toHaveBeenCalledOnce();
    expect(get()).toMatchObject({
      cliPairingCode: '123456',
      cliCodeIsLive: true,
      lastToastMessage: null,
    });
    mint.mockResolvedValueOnce(live('654321'));
    await refresh();
    expect(mint).toHaveBeenCalledTimes(2);
    expect(get().cliPairingCode).toBe('654321');
  });

  it('hides expired codes, requests a new code on reopen and allows retry after failure', async () => {
    const now = Date.now();
    const expiry = new Date(now).toISOString();
    expect(validPairingCode('123456', expiry, now)).toBe(false);
    useAstewristStore.setState({
      cloudUserId: 'student',
      cliPairingCode: '123456',
      cliCodeIsLive: true,
      cliCodeExpiresAt: expiry,
    });
    mint.mockRejectedValueOnce(new Error('Offline'));
    await get().regenerateCliPairingCode('open');
    expect(mint).toHaveBeenCalledOnce();
    expect(get()).toMatchObject({
      cloudError: 'Could not get a pairing code. Check your connection and refresh.',
      loadingPairingCode: false,
      cliCodeIsLive: false,
    });
    await get().regenerateCliPairingCode();
    expect(get()).toMatchObject({ cloudError: null, cliCodeIsLive: true });
  });

  it.each(['other', 'student'])(
    'ignores a stale response during a fresh login as %s',
    async (userId) => {
      useAstewristStore.setState({ cloudUserId: 'student' });
      let resolveOld!: (value: ReturnType<typeof live>) => void;
      mint.mockReturnValueOnce(new Promise((resolve) => { resolveOld = resolve; }));
      const stale = get().regenerateCliPairingCode('open');
      await get().signOutCloud();
      useAstewristStore.setState({ cloudUserId: userId });
      let resolveNew!: (value: ReturnType<typeof live>) => void;
      mint.mockReturnValueOnce(new Promise((resolve) => { resolveNew = resolve; }));
      const fresh = get().regenerateCliPairingCode('open');
      resolveOld(live('123456'));
      await stale;
      expect(get()).toMatchObject({ cliCodeIsLive: false, loadingPairingCode: true });
      resolveNew(live('654321'));
      await fresh;
      expect(get()).toMatchObject({ cliPairingCode: '654321', loadingPairingCode: false });
    },
  );
});
