import { afterAll, describe, expect, it, vi } from 'vitest';
import { SessionConfigSchema } from '@astewrist/core';
import { recordSessionStartInCloud, revokeCliHostToken } from './supabase';

const { insert, single, eq } = vi.hoisted(() => {
  vi.stubEnv('EXPO_PUBLIC_SUPABASE_URL', 'https://example.org');
  vi.stubEnv('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'test-only');
  const single = vi.fn();
  const eq = vi.fn(() => ({ select: () => ({ single }) }));
  return { insert: vi.fn(), single, eq };
});
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table: string) => {
      if (table === 'pabantay_sessions') return { insert };
      if (table === 'pabantay_cli_tokens') return { update: () => ({ eq }) };
      throw Error('Unexpected table');
    },
  }),
}));
afterAll(() => vi.unstubAllEnvs());

describe('cloud privacy', () => {
  it('keeps the Build command and its arguments off the server without mutating the local session', async () => {
    const watchedCommand = 'node build.js --file private-notes.txt';
    const config = SessionConfigSchema.parse({
      mode: 'build_ml_watch', title: 'Build', durationMinutes: 20, watchedCommand,
    });
    await recordSessionStartInCloud('student', config, 0);
    expect(insert).toHaveBeenCalledOnce();
    const [row] = insert.mock.calls[0];
    expect(row.config_json).toMatchObject({ title: 'Build', durationMinutes: 20 });
    expect(row.config_json).not.toHaveProperty('watchedCommand');
    expect(JSON.stringify(row)).not.toContain('private-notes');
    expect(config.watchedCommand).toBe(watchedCommand);
  });

  it.each([
    { data: null, error: null },
    { data: { id: 'other' }, error: null },
    { data: null, error: { message: 'database details' } },
  ])('rejects an unconfirmed revocation without exposing database diagnostics', async (result) => {
    single.mockResolvedValueOnce(result);
    await expect(revokeCliHostToken('laptop')).rejects.toThrow('Could not confirm laptop revocation');
    expect(eq).toHaveBeenCalledWith('id', 'laptop');
  });

  it('accepts a confirmed revocation for the requested laptop', async () => {
    single.mockResolvedValueOnce({ data: { id: 'laptop' }, error: null });
    await expect(revokeCliHostToken('laptop')).resolves.toBeUndefined();
  });
});
