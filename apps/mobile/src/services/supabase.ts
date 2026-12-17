import { isRecoveryCallback } from './account';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import {
  CliJobEventSchema,
  type ActivityLogEntry,
  type CliJobEvent,
  type GearTag,
  type Locale,
  type SessionConfig,
  type ThemeMode,
} from '@astewrist/core';

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}

const webStorageAdapter = {
  getItem: (key: string) => {
    try {
      return Promise.resolve(
        typeof window !== 'undefined' ? window.localStorage.getItem(key) : null,
      );
    } catch {
      return Promise.resolve(null);
    }
  },
  setItem: (key: string, value: string) => {
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota / private mode
    }
    return Promise.resolve();
  },
  removeItem: (key: string) => {
    try {
      if (typeof window !== 'undefined') window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
    return Promise.resolve();
  },
};

const loginPage =
  Platform.OS === 'web' && typeof window !== 'undefined' && window.location.pathname === '/login';
export const recoveryPage = loginPage && isRecoveryCallback(window.location.pathname, window.location.hash);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        // Never reuse, overwrite or broadcast a regular session for a password reset.
        ...(recoveryPage
          ? { storageKey: 'pabantay-recovery', autoRefreshToken: false, persistSession: false }
          : {
              storage: Platform.OS === 'web' ? webStorageAdapter : AsyncStorage,
              autoRefreshToken: true,
              persistSession: true,
            }),
        detectSessionInUrl: loginPage,
      },
    });
  }
  return cachedClient;
}

export interface PairedCliHost {
  id: string;
  label: string;
  tokenPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface CloudSnapshot {
  profile: {
    displayName: string;
    studentCourse: string;
    locale: Locale;
    theme: ThemeMode;
    vibrationStrength: number;
    phoneFallbackEnabled: boolean;
    protectionEnabled: boolean;
  } | null;
  tags: GearTag[];
  logs: ActivityLogEntry[];
  cliHosts: PairedCliHost[];
}

export async function ensureCloudProfile(
  userId: string,
  defaults: {
    displayName: string;
    studentCourse: string;
    locale: Locale;
    theme: ThemeMode;
    vibrationStrength: number;
    phoneFallbackEnabled: boolean;
    protectionEnabled: boolean;
  },
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await client.from('pabantay_profiles').upsert(
    {
      id: userId,
      display_name: defaults.displayName,
      student_course: defaults.studentCourse,
      locale: defaults.locale,
      theme: defaults.theme,
      vibration_strength: defaults.vibrationStrength,
      phone_fallback_enabled: defaults.phoneFallbackEnabled,
      protection_enabled: defaults.protectionEnabled,
    },
    { onConflict: 'id', ignoreDuplicates: true },
  );
}

export async function fetchCloudSnapshot(userId: string): Promise<CloudSnapshot> {
  const client = getSupabaseClient();
  if (!client) {
    return { profile: null, tags: [], logs: [], cliHosts: [] };
  }

  const [profileRes, devicesRes, logsRes, tokensRes] = await Promise.all([
    client
      .from('pabantay_profiles')
      .select(
        'display_name, student_course, locale, theme, vibration_strength, phone_fallback_enabled, protection_enabled',
      )
      .eq('id', userId)
      .maybeSingle(),
    client
      .from('pabantay_devices')
      .select('*')
      .eq('user_id', userId)
      .eq('kind', 'tag')
      .order('created_at', { ascending: false }),
    client
      .from('pabantay_activity_logs')
      .select('id, category, title, subtitle, severity, created_at, metadata')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(40),
    client
      .from('pabantay_cli_tokens')
      .select('id, label, token_prefix, last_used_at, created_at')
      .eq('user_id', userId)
      .is('revoked_at', null)
      .order('created_at', { ascending: false }),
  ]);

  const profile = profileRes.data
    ? {
        displayName: profileRes.data.display_name,
        studentCourse: profileRes.data.student_course,
        locale: (profileRes.data.locale === 'fil' ? 'fil' : 'en') as Locale,
        theme: (profileRes.data.theme === 'light' ? 'light' : 'dark') as ThemeMode,
        vibrationStrength: profileRes.data.vibration_strength ?? 75,
        phoneFallbackEnabled: profileRes.data.phone_fallback_enabled ?? true,
        protectionEnabled: profileRes.data.protection_enabled ?? true,
      }
    : null;

  const tags: GearTag[] = (devicesRes.data ?? []).map((row) => ({
    id: row.mac_or_sim_id,
    preset: row.preset === 'band' ? 'custom' : row.preset,
    name: row.name,
    icon: row.icon,
    guardMode: row.guard_mode,
    proximityState: row.proximity_state,
    rssiDbm: row.rssi_dbm,
    smoothedRssiDbm: row.rssi_dbm,
    batteryPct: row.battery_pct,
    lastSeenLocation: row.last_seen_label,
    lastSeenAtMs: new Date(row.last_seen_at).getTime(),
    isGuarded: row.is_guarded,
    sensitivityOffsetDbm: row.sensitivity_offset_dbm ?? 0,
    gracePeriodSec: row.grace_period_sec ?? 10,
    pendingState: null,
    pendingCount: 0,
    outOfRangeSinceMs: null,
    alarmActive: false,
  }));

  const logs: ActivityLogEntry[] = (logsRes.data ?? []).map((row) => ({
    id: row.id,
    category: row.category,
    title: row.title,
    subtitle: row.subtitle,
    severity: row.severity,
    createdAtMs: new Date(row.created_at).getTime(),
    metadata: row.metadata ?? undefined,
  }));

  const cliHosts: PairedCliHost[] = (tokensRes.data ?? []).map((row) => ({
    id: row.id,
    label: row.label,
    tokenPrefix: row.token_prefix,
    lastUsedAt: row.last_used_at,
    createdAt: row.created_at,
  }));

  return { profile, tags, logs, cliHosts };
}

export async function syncTagToCloud(userId: string, tag: GearTag): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await client.from('pabantay_devices').upsert(
    {
      user_id: userId,
      kind: 'tag',
      preset: tag.preset,
      name: tag.name,
      icon: tag.icon,
      mac_or_sim_id: tag.id,
      guard_mode: tag.guardMode,
      proximity_state: tag.proximityState,
      rssi_dbm: Math.round(tag.rssiDbm),
      battery_pct: Math.round(tag.batteryPct),
      last_seen_label: tag.lastSeenLocation,
      last_seen_at: new Date(tag.lastSeenAtMs).toISOString(),
      is_guarded: tag.isGuarded,
      sensitivity_offset_dbm: tag.sensitivityOffsetDbm,
      grace_period_sec: tag.gracePeriodSec,
    },
    { onConflict: 'user_id,mac_or_sim_id' },
  );
}

export async function recordSessionStartInCloud(
  userId: string,
  config: SessionConfig,
  startedAtMs: number,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await client.from('pabantay_sessions').insert({
    user_id: userId,
    mode: config.mode,
    title: config.title,
    status: 'active',
    config_json: config,
    started_at: new Date(startedAtMs).toISOString(),
    target_end_at: new Date(startedAtMs + config.durationMinutes * 60_000).toISOString(),
  });
}

export async function insertLogInCloud(
  userId: string,
  entry: Omit<ActivityLogEntry, 'id'>,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await client.from('pabantay_activity_logs').insert({
    user_id: userId,
    category: entry.category,
    title: entry.title,
    subtitle: entry.subtitle,
    severity: entry.severity,
    metadata: entry.metadata ?? {},
    created_at: new Date(entry.createdAtMs).toISOString(),
  });
}

export async function createLiveCliPairingCode(): Promise<{
  code: string;
  expiresAt: string;
}> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase is not configured');

  const { data: sessionData } = await client.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) throw new Error('Sign in to Cloud Sync first to mint a live CLI pairing code');

  const res = await fetch(`${SUPABASE_URL}/functions/v1/pabantay-cli-pair`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ action: 'create' }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error ?? 'Failed to create CLI pairing code');
  }
  return { code: data.code, expiresAt: data.expiresAt };
}

export async function revokeCliHostToken(tokenId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client
    .from('pabantay_cli_tokens')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', tokenId);
}

export async function sendCloudTestJobEvent(payload: CliJobEvent): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase is not configured');

  const { data: sessionData } = await client.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) throw new Error('Sign in to Cloud Sync to send a live cloud webhook event');

  const res = await fetch(`${SUPABASE_URL}/functions/v1/pabantay-job-events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error ?? 'Cloud job webhook failed');
  }
}

export function subscribeToAstewristRealtime(
  userId: string,
  callbacks: {
    onCliJobEvent: (event: CliJobEvent) => void;
    onRemoteLogInserted: (entry: ActivityLogEntry) => void;
    onStatusChange?: (status: string) => void;
  },
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => undefined;

  const channel: RealtimeChannel = client
    .channel(`pabantay:user:${userId}`)
    .on('broadcast', { event: 'cli_job_event' }, ({ payload }) => {
      const parsed = CliJobEventSchema.safeParse(payload);
      if (parsed.success) {
        callbacks.onCliJobEvent(parsed.data);
      }
    })
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'pabantay_activity_logs',
        filter: `user_id=eq.${userId}`,
      },
      (change) => {
        const row = change.new as Record<string, unknown>;
        if (!row?.id || !row?.title) return;
        callbacks.onRemoteLogInserted({
          id: String(row.id),
          category: (row.category as ActivityLogEntry['category']) ?? 'jobs',
          title: String(row.title),
          subtitle: String(row.subtitle ?? ''),
          severity: (row.severity as ActivityLogEntry['severity']) ?? 'info',
          createdAtMs: row.created_at ? new Date(String(row.created_at)).getTime() : Date.now(),
        });
      },
    )
    .subscribe((status) => {
      callbacks.onStatusChange?.(status);
    });

  return () => {
    void client.removeChannel(channel);
  };
}
