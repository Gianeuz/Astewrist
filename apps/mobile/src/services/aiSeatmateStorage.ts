import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import {
  DEFAULT_SEATMATE_PREFERENCES,
  SeatmateCardSchema,
  SeatmateChatMessageSchema,
  SeatmateMemoryNoteSchema,
  SeatmateModelSchema,
  SeatmatePreferencesSchema,
  SeatmateSourceSchema,
  SeatmateToneSchema,
  type SeatmateCard,
  type SeatmateChatMessage,
  type SeatmateMemoryNote,
  type SeatmateModel,
  type SeatmatePreferences,
  type SeatmateSource,
  type SeatmateTone,
} from '@astewrist/core';
import type { SeatmateErrorCode } from '../../../../supabase/functions/_shared/ai-seatmate';

export interface CachedSeatmateCheckIn {
  fingerprint: string;
  card: SeatmateCard;
  source: SeatmateSource;
  tone?: SeatmateTone;
  model?: SeatmateModel;
  fallbackReason?: SeatmateErrorCode;
  quotaWindow?: 'minute' | 'day';
  updatedAt: number;
}

export interface CachedSeatmateReaction {
  card: SeatmateCard;
  source: SeatmateSource;
  tone?: SeatmateTone;
  model?: SeatmateModel;
  fallbackReason?: SeatmateErrorCode;
  quotaWindow?: 'minute' | 'day';
  updatedAt: number;
}

export interface SeatmateStoredState {
  prefs: SeatmatePreferences;
  checkIn: CachedSeatmateCheckIn | null;
  reactions: Record<string, CachedSeatmateReaction>;
  memory: SeatmateMemoryNote[];
  chat: SeatmateChatMessage[];
}

export const SEATMATE_MAX_REACTIONS = 20;
export const SEATMATE_MAX_MEMORY = 6;
export const SEATMATE_MAX_CHAT = 24;

export function seatmateStateKey(uid: string): string {
  return `pabantay:seatmate:v1:${uid}`;
}

export function seatmateByokKey(uid: string): string {
  return `pabantay:seatmate:byok:v1:${uid}`;
}

function seatmateSessionByokKey(uid: string): string {
  return `pabantay:seatmate:byok-session:v1:${uid}`;
}

export function emptySeatmateState(): SeatmateStoredState {
  return {
    prefs: { ...DEFAULT_SEATMATE_PREFERENCES },
    checkIn: null,
    reactions: {},
    memory: [],
    chat: [],
  };
}

export function capSeatmateReactions(
  reactions: Record<string, CachedSeatmateReaction>,
  max = SEATMATE_MAX_REACTIONS,
): Record<string, CachedSeatmateReaction> {
  const entries = Object.entries(reactions).sort(
    ([, a], [, b]) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0),
  );
  return Object.fromEntries(entries.slice(0, max));
}

function readWebSessionKey(key: string): string | null {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(key);
    }
  } catch {
    // Ignore storage access errors in private/restricted browsers
  }
  return null;
}

function writeWebSessionKey(key: string, value: string | null): void {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.sessionStorage) {
      if (value === null) window.sessionStorage.removeItem(key);
      else window.sessionStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage access errors
  }
}

function parseCachedCardEntry(raw: unknown): CachedSeatmateReaction | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const card = SeatmateCardSchema.safeParse(obj.card);
  const source = SeatmateSourceSchema.safeParse(obj.source);
  if (!card.success || !source.success) return null;
  const model = SeatmateModelSchema.safeParse(obj.model);
  const tone = SeatmateToneSchema.safeParse(obj.tone);
  const updatedAt = typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
    ? obj.updatedAt
    : 0;
  return {
    card: card.data,
    source: source.data,
    ...(tone.success ? { tone: tone.data } : {}),
    ...(model.success ? { model: model.data } : {}),
    ...(typeof obj.fallbackReason === 'string'
      ? { fallbackReason: obj.fallbackReason as SeatmateErrorCode }
      : {}),
    ...(obj.quotaWindow === 'minute' || obj.quotaWindow === 'day'
      ? { quotaWindow: obj.quotaWindow }
      : {}),
    updatedAt,
  };
}

function hydrateStoredState(raw: string | null): SeatmateStoredState {
  if (!raw) return emptySeatmateState();
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return emptySeatmateState();
    const prefsRes = SeatmatePreferencesSchema.safeParse(parsed.prefs ?? {});
    const prefs = prefsRes.success ? prefsRes.data : { ...DEFAULT_SEATMATE_PREFERENCES };

    let checkIn: CachedSeatmateCheckIn | null = null;
    if (parsed.checkIn && typeof parsed.checkIn === 'object') {
      const ci = parsed.checkIn as Record<string, unknown>;
      const entry = parseCachedCardEntry(ci);
      if (entry && typeof ci.fingerprint === 'string' && ci.fingerprint.length > 0) {
        checkIn = { fingerprint: ci.fingerprint, ...entry };
      }
    }

    const reactions: Record<string, CachedSeatmateReaction> = {};
    if (parsed.reactions && typeof parsed.reactions === 'object') {
      for (const [k, v] of Object.entries(parsed.reactions as Record<string, unknown>)) {
        const entry = parseCachedCardEntry(v);
        if (entry) reactions[k] = entry;
      }
    }

    const memory: SeatmateMemoryNote[] = Array.isArray(parsed.memory)
      ? parsed.memory
          .map((item) => SeatmateMemoryNoteSchema.safeParse(item))
          .filter((res) => res.success)
          .map((res) => res.data)
          .slice(0, SEATMATE_MAX_MEMORY)
      : [];

    const chat: SeatmateChatMessage[] = Array.isArray(parsed.chat)
      ? parsed.chat
          .map((item) => SeatmateChatMessageSchema.safeParse(item))
          .filter((res) => res.success)
          .map((res) => res.data)
          .slice(-SEATMATE_MAX_CHAT)
      : [];

    return {
      prefs,
      checkIn,
      reactions: capSeatmateReactions(reactions),
      memory,
      chat,
    };
  } catch {
    return emptySeatmateState();
  }
}

export async function loadSeatmateState(
  uid: string | null,
  guestMode: boolean,
): Promise<{ state: SeatmateStoredState; byokKey: string | null }> {
  // Guest data and keys stay strictly in memory.
  if (!uid || guestMode) {
    return { state: emptySeatmateState(), byokKey: null };
  }

  const [rawState, rawPersistedKey] = await Promise.all([
    AsyncStorage.getItem(seatmateStateKey(uid)).catch(() => null),
    AsyncStorage.getItem(seatmateByokKey(uid)).catch(() => null),
  ]);

  const state = hydrateStoredState(rawState);

  if (state.prefs.byokSessionOnly) {
    // Defense-in-depth: purge any stale persisted key when session-only mode is active.
    if (rawPersistedKey) {
      void AsyncStorage.removeItem(seatmateByokKey(uid)).catch(() => undefined);
    }
    const sessionKey = readWebSessionKey(seatmateSessionByokKey(uid))?.trim() || null;
    return { state, byokKey: sessionKey };
  }

  const persisted = rawPersistedKey?.trim() || null;
  return { state, byokKey: persisted };
}

export async function saveSeatmateState(
  uid: string | null,
  guestMode: boolean,
  state: SeatmateStoredState,
): Promise<void> {
  if (!uid || guestMode) return;
  const payload: SeatmateStoredState = {
    prefs: state.prefs,
    checkIn: state.checkIn,
    reactions: capSeatmateReactions(state.reactions),
    memory: state.memory.slice(0, SEATMATE_MAX_MEMORY),
    chat: state.chat.slice(-SEATMATE_MAX_CHAT),
  };
  await AsyncStorage.setItem(seatmateStateKey(uid), JSON.stringify(payload)).catch(() => undefined);
}

export async function saveSeatmateByokKey(
  uid: string | null,
  guestMode: boolean,
  apiKey: string,
  sessionOnly: boolean,
): Promise<void> {
  // Guest keys stay strictly in memory (never written to AsyncStorage or sessionStorage).
  if (!uid || guestMode) return;

  const trimmed = apiKey.trim();
  if (!trimmed) {
    await clearSeatmateByokKey(uid);
    return;
  }

  if (sessionOnly) {
    await AsyncStorage.removeItem(seatmateByokKey(uid)).catch(() => undefined);
    writeWebSessionKey(seatmateSessionByokKey(uid), trimmed);
  } else {
    writeWebSessionKey(seatmateSessionByokKey(uid), null);
    await AsyncStorage.setItem(seatmateByokKey(uid), trimmed).catch(() => undefined);
  }
}

export function clearSeatmateSessionByokKey(uid: string | null): void {
  if (!uid) return;
  writeWebSessionKey(seatmateSessionByokKey(uid), null);
}

export async function clearSeatmateByokKey(uid: string | null): Promise<void> {
  if (!uid) return;
  writeWebSessionKey(seatmateSessionByokKey(uid), null);
  await AsyncStorage.removeItem(seatmateByokKey(uid)).catch(() => undefined);
}

export async function clearSeatmateHistory(
  uid: string | null,
  guestMode: boolean,
  currentPrefs: SeatmatePreferences,
): Promise<SeatmateStoredState> {
  const cleared: SeatmateStoredState = {
    prefs: currentPrefs,
    checkIn: null,
    reactions: {},
    memory: [],
    chat: [],
  };
  await saveSeatmateState(uid, guestMode, cleared);
  return cleared;
}
