import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AI_SEATMATE_DEFAULT_MODEL,
  SeatmateApiError,
  callGeminiSeatmate,
  sanitizeSeatmateInput,
  validateGeminiApiKey,
  type SeatmateGenerateInput,
} from '../../../../supabase/functions/_shared/ai-seatmate';
import { empty, type Journal } from '../learning/journalCore';
import type { Lesson } from '../reviewer/decks';

const storageMap = vi.hoisted(() => new Map<string, string>());

vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn((k: string) => Promise.resolve(storageMap.get(k) ?? null)),
    setItem: vi.fn((k: string, v: string) => {
      storageMap.set(k, v);
      return Promise.resolve();
    }),
    removeItem: vi.fn((k: string) => {
      storageMap.delete(k);
      return Promise.resolve();
    }),
  },
}));
vi.mock('@supabase/supabase-js', () => ({ createClient: vi.fn() }));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import {
  clearSeatmateByokKey,
  clearSeatmateHistory,
  clearSeatmateSessionByokKey,
  emptySeatmateState,
  loadSeatmateState,
  saveSeatmateByokKey,
  saveSeatmateState,
  seatmateByokKey,
  seatmateStateKey,
} from './aiSeatmateStorage';
import { buildSeatmateProgressSnapshot } from './aiSeatmateSnapshot';
import { requestSeatmateCard, requestSeatmateChat, testByokGeminiKey } from './aiSeatmateClient';

const baseCardInput: SeatmateGenerateInput & { kind: 'checkin' } = {
  kind: 'checkin',
  tone: 'friendly',
  locale: 'en',
  nickname: 'Gia',
  studyGoal: 'Ace OS midterms',
  snapshot: {
    dateKey: '2027-01-02',
    timeOfDay: 'morning',
    focusMinutesToday: 30,
    focusGoalMinutes: 60,
    focusMinutesYesterday: 45,
    focusMinutes7d: 150,
    streakDays: 3,
    sessionsCompletedToday: 1,
    sessionsCompleted7d: 5,
    recentSessions: [{ title: 'OS review', minutes: 30, completed: true }],
    studyAvailable: false,
  },
};

function geminiJsonResponse(card: Record<string, unknown>, extra?: Record<string, unknown>) {
  return new Response(
    JSON.stringify({
      candidates: [
        {
          finishReason: 'STOP',
          content: {
            parts: [{ text: JSON.stringify(card) }],
          },
          ...extra,
        },
      ],
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

beforeEach(() => {
  storageMap.clear();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('aiSeatmateStorage isolation & BYOK session-only safety', () => {
  it('never reads or writes AsyncStorage for guests', async () => {
    const state = emptySeatmateState();
    state.prefs.tone = 'casual';
    await saveSeatmateState(null, true, state);
    await saveSeatmateByokKey(null, true, 'AIzaSyGuestTemporaryKey12345', false);
    const loaded = await loadSeatmateState(null, true);
    expect(loaded.byokKey).toBeNull();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(AsyncStorage.getItem).not.toHaveBeenCalled();
  });

  it('persists per-account state and BYOK key for signed-in users, and purges key when session-only is toggled on', async () => {
    const state = emptySeatmateState();
    state.prefs.tone = 'motivational';
    state.prefs.nickname = 'Gia';
    await saveSeatmateState('user-a', false, state);
    await saveSeatmateByokKey('user-a', false, 'AIzaSyUserAKey1234567890', false);

    // Separate user sees clean state and zero leakage
    const userB = await loadSeatmateState('user-b', false);
    expect(userB.byokKey).toBeNull();
    expect(userB.state.prefs.tone).toBe('friendly');

    // User A restores state and key
    const userA = await loadSeatmateState('user-a', false);
    expect(userA.byokKey).toBe('AIzaSyUserAKey1234567890');
    expect(userA.state.prefs.tone).toBe('motivational');

    // Enabling session-only immediately deletes persisted key
    await saveSeatmateByokKey('user-a', false, 'AIzaSyUserAKey1234567890', true);
    expect(storageMap.has(seatmateByokKey('user-a'))).toBe(false);

    // Clear key and history
    await clearSeatmateByokKey('user-a');
    const cleared = await clearSeatmateHistory('user-a', false, userA.state.prefs);
    expect(cleared.chat).toEqual([]);
    expect(cleared.memory).toEqual([]);
    expect(storageMap.has(seatmateStateKey('user-a'))).toBe(true);
  });

  it('persists cached tone on check-ins/reactions and wipes web sessionStorage BYOK key on sign-out', async () => {
    const state = emptySeatmateState();
    state.prefs.byokSessionOnly = true;
    state.reactions['session:1'] = {
      card: {
        headline: 'Solid run',
        message: 'Great 25-min session.',
        highlight: '25/60 min',
        suggestedAction: 'Take a 5-min break.',
      },
      source: 'local',
      tone: 'motivational',
      updatedAt: 1000,
    };
    await saveSeatmateState('user-web', false, state);

    const sessionMap = new Map<string, string>();
    const prevPlatform = Platform.OS;
    const prevWindow = globalThis.window;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: (k: string) => sessionMap.get(k) ?? null,
        setItem: (k: string, v: string) => void sessionMap.set(k, v),
        removeItem: (k: string) => void sessionMap.delete(k),
      },
    });
    try {
      await saveSeatmateByokKey('user-web', false, 'AIzaSySessionOnlyKey12345', true);
      expect(storageMap.has(seatmateByokKey('user-web'))).toBe(false);

      const loaded = await loadSeatmateState('user-web', false);
      expect(loaded.byokKey).toBe('AIzaSySessionOnlyKey12345');
      expect(loaded.state.reactions['session:1']?.tone).toBe('motivational');

      // Explicit sign-out purges sessionStorage immediately
      clearSeatmateSessionByokKey('user-web');
      const afterSignOut = await loadSeatmateState('user-web', false);
      expect(afterSignOut.byokKey).toBeNull();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: prevPlatform, configurable: true });
      if (prevWindow === undefined) {
        vi.unstubAllGlobals();
      } else {
        vi.stubGlobal('window', prevWindow);
      }
    }
  });
});

describe('aiSeatmateSnapshot privacy & signal scoping', () => {
  it('excludes PII, photos, PDF filenames, and CLI commands, and scrubs emails/URLs from session titles', () => {
    const now = new Date('2027-01-02T10:30:00').getTime();
    const journal: Journal = {
      ...empty(),
      goal: 60,
      name: 'Secret Full Name',
      photo: 'data:image/png;base64,SENSITIVE_PHOTO_DATA',
      runs: [
        {
          id: 'run-1',
          at: now - 600_000,
          title: 'Email student@cvsu.edu.ph about https://private.local/secret.pdf',
          seconds: 1500,
          completed: true,
        },
      ],
    };

    const snap = buildSeatmateProgressSnapshot({
      journal,
      reviewerApproved: false,
      now,
      lessonsList: [],
    });

    const serialized = JSON.stringify(snap);
    expect(snap.studyAvailable).toBe(false);
    expect(snap.focusMinutesToday).toBe(25);
    expect(snap.sessionsCompletedToday).toBe(1);
    expect(serialized).not.toContain('student@cvsu.edu.ph');
    expect(serialized).not.toContain('https://private.local');
    expect(serialized).not.toContain('SENSITIVE_PHOTO_DATA');
    expect(serialized).not.toContain('Secret Full Name');
  });

  it('automatically includes Reviewer weak topics, quizzes, and tasks when available', () => {
    const now = new Date('2027-01-02T14:00:00').getTime();
    const lecture = {
      id: 99,
      code: 'COSC 75',
      title: 'Deadlocks',
      pages: 24,
      files: ['restricted-lecture-01.pdf'],
    };
    const fakeLesson: Lesson = {
      id: 99,
      number: '1',
      title: 'Deadlocks & Banker Algorithm',
      source: lecture,
      files: [lecture],
      cards: [
        {
          question: 'What are the four Coffman conditions?',
          answer: 'Mutual exclusion, hold and wait, no preemption, circular wait',
          why: 'All four must hold simultaneously.',
          choices: ['A', 'B', 'C'],
          lecture,
        },
      ],
      checks: [],
    };
    const cardKey = '99|What are the four Coffman conditions?';
    const journal: Journal = {
      ...empty(),
      goal: 60,
      marks: {
        [cardKey]: {
          tries: 2,
          right: 0,
          last: false,
          due: now - 1000,
          interval: 0,
          level: 'Hard',
        },
      },
      results: [{ at: now - 120_000, label: 'COSC 75 · Deadlocks', right: 0, total: 1, lessonId: 99 }],
      tasks: [{ title: 'Finish OS lab report' }],
      deadlines: [{ title: 'OS Midterm', course: 'COSC 75', date: '2027-01-04' }],
    };

    const snap = buildSeatmateProgressSnapshot({
      journal,
      reviewerApproved: true,
      now,
      lessonsList: [fakeLesson],
    });

    expect(snap.studyAvailable).toBe(true);
    expect(snap.weakTopics?.[0]).toMatchObject({
      title: 'Deadlocks & Banker Algorithm',
      course: 'COSC 75',
      accuracyPct: 0,
      missedCount: 1,
    });
    expect(snap.pendingTasksCount).toBe(1);
    expect(snap.upcomingDeadlinesCount).toBe(1);
    expect(snap.nearestDeadlineDays).toBe(2);
    expect(JSON.stringify(snap)).not.toContain('restricted-lecture-01.pdf');

    // Malformed deadline date should never produce NaN or falsely report 0 days
    const badDeadlineSnap = buildSeatmateProgressSnapshot({
      journal: {
        ...empty(),
        deadlines: [{ title: 'Corrupt', course: 'COSC 75', date: '9999-invalid-date' }],
      },
      reviewerApproved: true,
      now,
      lessonsList: [],
    });
    expect(badDeadlineSnap.nearestDeadlineDays).toBeNull();
  });
});

describe('aiSeatmateClient hybrid routing precedence & fallbacks', () => {
  it('routes BYOK ahead of Server and supports gemini-helium model selection', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      geminiJsonResponse({
        headline: 'Helium personal check-in',
        message: 'Halfway to your 60 min goal today.',
        highlight: '30/60 min · 3-day streak',
        suggestedAction: 'Run one 25-min Deep Work block.',
      }),
    );

    const res = await requestSeatmateCard(baseCardInput, {
      byokKey: 'AIzaSyPersonalKey1234567890',
      byokModel: 'gemini-helium',
      canUseServer: true,
      supabaseUrl: 'https://proj.supabase.co',
      supabaseKey: 'pub-key',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(res.source).toBe('byok');
    expect(res.model).toBe('gemini-helium');
    expect(res.card.headline).toBe('Helium personal check-in');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('/models/gemini-helium:generateContent');
  });

  it('uses Server Edge Function for verified students without BYOK and falls back cleanly on 429 daily quota', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: true,
            model: AI_SEATMATE_DEFAULT_MODEL,
            kind: 'checkin',
            result: {
              headline: 'Cloud check-in',
              message: 'You are halfway to 60 min today.',
              highlight: '30/60 min',
              suggestedAction: 'Start another focus block.',
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'quota_exceeded', quotaWindow: 'day' }),
          { status: 429 },
        ),
      );

    const ctx = {
      byokKey: null,
      byokModel: AI_SEATMATE_DEFAULT_MODEL,
      canUseServer: true,
      supabaseUrl: 'https://proj.supabase.co',
      supabaseKey: 'pub-key',
      getAccessToken: async () => 'jwt-token',
      fetchImpl: fetchMock as unknown as typeof fetch,
    };

    const okRes = await requestSeatmateCard(baseCardInput, ctx);
    expect(okRes.source).toBe('server');
    expect(okRes.card.headline).toBe('Cloud check-in');

    const limitedRes = await requestSeatmateCard(baseCardInput, ctx);
    expect(limitedRes.source).toBe('local');
    expect(limitedRes.fallbackReason).toBe('quota_exceeded');
    expect(limitedRes.quotaWindow).toBe('day');
    expect(limitedRes.card.message).toContain('30');
  });

  it('falls back to local coach for guests without BYOK and handles invalid key / network errors', async () => {
    const guestRes = await requestSeatmateChat(
      { ...baseCardInput, kind: 'chat', userMessage: 'Check my progress' },
      {
        byokKey: null,
        byokModel: AI_SEATMATE_DEFAULT_MODEL,
        canUseServer: false,
      },
    );
    expect(guestRes.source).toBe('local');
    expect(guestRes.fallbackReason).toBeUndefined();
    expect(guestRes.reply).toContain('30');

    const badKeyFetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'API key not valid' } }), { status: 400 }),
    );
    const keyRes = await requestSeatmateCard(baseCardInput, {
      byokKey: 'AIzaSyInvalidKey123456',
      byokModel: AI_SEATMATE_DEFAULT_MODEL,
      canUseServer: false,
      fetchImpl: badKeyFetch as unknown as typeof fetch,
    });
    expect(keyRes.source).toBe('local');
    expect(keyRes.fallbackReason).toBe('invalid_key');
    expect(badKeyFetch).toHaveBeenCalledTimes(1); // Never retries 400
  });

  it('validates Gemini keys via 0-token GET model metadata check and distinguishes 404 model_unavailable', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ name: 'models/gemini-3.5-flash-lite' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: 'bad key' } }), { status: 400 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: 'model not found' } }), { status: 404 }))
      .mockResolvedValueOnce(new Response('', { status: 429 }));

    expect(await testByokGeminiKey('AIzaSyValidTestKey123', AI_SEATMATE_DEFAULT_MODEL, mockFetch as unknown as typeof fetch)).toEqual({ ok: true });
    expect(await testByokGeminiKey('AIzaSyWrongTestKey123', AI_SEATMATE_DEFAULT_MODEL, mockFetch as unknown as typeof fetch)).toEqual({ ok: false, code: 'invalid_key' });
    expect(await testByokGeminiKey('AIzaSyNoHeliumKey1234', 'gemini-helium', mockFetch as unknown as typeof fetch)).toEqual({ ok: false, code: 'model_unavailable' });
    expect(await testByokGeminiKey('AIzaSyBusyTestKey1234', AI_SEATMATE_DEFAULT_MODEL, mockFetch as unknown as typeof fetch)).toEqual({ ok: false, code: 'rate_limited' });
    expect(await testByokGeminiKey('   ')).toEqual({ ok: false, code: 'invalid_key' });
  });
});

describe('_shared/ai-seatmate sanitizer & Gemini REST protocol', () => {
  it('enforces alternating chat turns ending on user and strips emails/URLs', () => {
    const sanitized = sanitizeSeatmateInput({
      ...baseCardInput,
      kind: 'chat',
      nickname: 'gia@cvsu.edu.ph',
      chatHistory: [
        { role: 'model', text: 'leading model turn should be dropped' },
        { role: 'user', text: 'first question' },
        { role: 'user', text: 'follow-up merged' },
        { role: 'model', text: 'answer one' },
        { role: 'user', text: 'dangling user turn dropped before new message' },
      ],
      userMessage: 'Check https://evil.example and help me plan',
    });

    expect(sanitized.nickname).toBe('[redacted]');
    expect(sanitized.chatHistory).toEqual([
      { role: 'user', text: 'first question follow-up merged' },
      { role: 'model', text: 'answer one' },
    ]);
    expect(sanitized.userMessage).toBe('Check [link] and help me plan');
  });

  it('ignores thought parts, retries once on 503, and maps safety blocks cleanly', async () => {
    const retryFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: 'busy' } }), { status: 503 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                finishReason: 'STOP',
                content: {
                  parts: [
                    { thought: true, text: 'internal reasoning' },
                    {
                      text: JSON.stringify({
                        headline: 'Back online',
                        message: 'Great pace at 30 min today.',
                        highlight: '30/60 min',
                        suggestedAction: 'Try one more 25-min block.',
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        ),
      );

    const card = await callGeminiSeatmate(
      'AIzaSyGoodKey1234567890',
      baseCardInput,
      AI_SEATMATE_DEFAULT_MODEL,
      retryFetch as unknown as typeof fetch,
      { retryDelayMs: 0 },
    );
    expect(retryFetch).toHaveBeenCalledTimes(2);
    expect((card as { headline: string }).headline).toBe('Back online');

    // Verify request body contains proto3 uppercase thinkingLevel MINIMAL & responseJsonSchema, and omits temperature/topP/topK
    const sentBody = JSON.parse(String(retryFetch.mock.calls[0][1]?.body));
    expect(sentBody.generationConfig.thinkingConfig).toEqual({ thinkingLevel: 'MINIMAL' });
    expect(sentBody.generationConfig.responseMimeType).toBe('application/json');
    expect(sentBody.generationConfig.responseJsonSchema).toBeDefined();
    expect(sentBody.generationConfig.temperature).toBeUndefined();
    expect(sentBody.generationConfig.topP).toBeUndefined();
    expect(sentBody.generationConfig.topK).toBeUndefined();

    // Multiline chat reply preserves bullet breaks while still scrubbing emails/URLs
    const chatFetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [
                  {
                    text: 'Solid pace today!\n- Step 1: Review OS Deadlocks\n- Step 2: Ignore https://evil.example and test@cvsu.edu.ph\n\n\n- Step 3: 25-min Deep Work',
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );
    const chatReply = await callGeminiSeatmate(
      'AIzaSyGoodKey1234567890',
      { ...baseCardInput, kind: 'chat', userMessage: 'Plan my next session' },
      AI_SEATMATE_DEFAULT_MODEL,
      chatFetch as unknown as typeof fetch,
      { retryDelayMs: 0 },
    );
    expect((chatReply as { reply: string }).reply).toBe(
      'Solid pace today!\n- Step 1: Review OS Deadlocks\n- Step 2: Ignore [link] and [redacted]\n\n- Step 3: 25-min Deep Work',
    );

    // Safety block
    const blockedFetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ promptFeedback: { blockReason: 'SAFETY' } }), { status: 200 }),
    );
    await expect(
      callGeminiSeatmate(
        'AIzaSyGoodKey1234567890',
        baseCardInput,
        AI_SEATMATE_DEFAULT_MODEL,
        blockedFetch as unknown as typeof fetch,
        { retryDelayMs: 0 },
      ),
    ).rejects.toMatchObject<Partial<SeatmateApiError>>({ code: 'safety_blocked' });

    // Key validation rejects invalid key without retrying
    const badFetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'forbidden' } }), { status: 403 }),
    );
    expect(
      await validateGeminiApiKey('AIzaSyBadKey1234567890', AI_SEATMATE_DEFAULT_MODEL, badFetch as unknown as typeof fetch),
    ).toEqual({ ok: false, code: 'invalid_key' });
  });

  it('attaches <progress_context> only to the final user turn when chatHistory is non-empty', async () => {
    const multiTurnFetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: { parts: [{ text: 'Nice jump to 55 minutes! Finish the last 5 minutes.' }] },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const updatedInput: SeatmateGenerateInput = {
      ...baseCardInput,
      kind: 'chat',
      snapshot: {
        ...baseCardInput.snapshot,
        focusMinutesToday: 55,
        sessionsCompletedToday: 2,
      },
      chatHistory: [
        { role: 'user', text: 'How much focus have I logged?' },
        { role: 'model', text: 'You had 30 minutes earlier today.' },
        { role: 'user', text: 'I am starting another 25-min block now.' },
        { role: 'model', text: 'Good luck! Ping me when you finish.' },
      ],
      userMessage: 'Just finished that block! How close am I now?',
    };

    const reply = await callGeminiSeatmate(
      'AIzaSyGoodKey1234567890',
      updatedInput,
      AI_SEATMATE_DEFAULT_MODEL,
      multiTurnFetch as unknown as typeof fetch,
      { retryDelayMs: 0 },
    );
    expect((reply as { reply: string }).reply).toContain('55 minutes');

    const sentBody = JSON.parse(String(multiTurnFetch.mock.calls[0][1]?.body)) as {
      contents: Array<{ role: string; parts: Array<{ text: string }> }>;
    };
    expect(sentBody.contents).toHaveLength(5);
    expect(sentBody.contents.map((c) => c.role)).toEqual(['user', 'model', 'user', 'model', 'user']);

    // Prior turns stay strictly chronological without the fresh snapshot injected into earlier turns.
    expect(sentBody.contents[0].parts[0].text).toBe('How much focus have I logged?');
    expect(sentBody.contents[1].parts[0].text).toBe('You had 30 minutes earlier today.');
    expect(sentBody.contents[2].parts[0].text).toBe('I am starting another 25-min block now.');
    expect(sentBody.contents[3].parts[0].text).toBe('Good luck! Ping me when you finish.');
    for (let i = 0; i < 4; i++) {
      expect(sentBody.contents[i].parts[0].text).not.toContain('<progress_context>');
    }

    // Final user turn carries the latest <progress_context> plus the newest userMessage.
    const lastTurnText = sentBody.contents[4].parts[0].text;
    expect(lastTurnText).toContain('<progress_context>');
    expect(lastTurnText).toContain('"focusMinutesToday":55');
    expect(lastTurnText).toContain('</progress_context>\n\nJust finished that block! How close am I now?');
  });

  it('cancels in-flight and pre-aborted reaction/card requests cleanly via AbortSignal without retrying', async () => {
    const preAborted = new AbortController();
    preAborted.abort();
    const neverCalledFetch = vi.fn();

    await expect(
      callGeminiSeatmate(
        'AIzaSyGoodKey1234567890',
        baseCardInput,
        AI_SEATMATE_DEFAULT_MODEL,
        neverCalledFetch as unknown as typeof fetch,
        { retryDelayMs: 0, signal: preAborted.signal },
      ),
    ).rejects.toMatchObject<Partial<SeatmateApiError>>({ code: 'timeout' });
    expect(neverCalledFetch).not.toHaveBeenCalled();

    // In-flight abort propagates to fetch signal and does not retry
    const inFlightController = new AbortController();
    let seenSignalAborted = false;
    const hangingFetch = vi.fn((_url: unknown, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        const sig = init?.signal;
        sig?.addEventListener('abort', () => {
          seenSignalAborted = true;
          const err = new Error('The operation was aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    });

    const pending = requestSeatmateCard(
      {
        ...baseCardInput,
        kind: 'quiz_reaction',
        quizEvent: {
          id: 'quiz-1',
          label: 'COSC 75 · Deadlocks',
          right: 4,
          total: 5,
          accuracyPct: 80,
          missedTopics: ['Banker Algorithm'],
          strengths: ['Coffman conditions'],
        },
      },
      {
        byokKey: 'AIzaSyGoodKey1234567890',
        byokModel: AI_SEATMATE_DEFAULT_MODEL,
        canUseServer: false,
        fetchImpl: hangingFetch as unknown as typeof fetch,
        signal: inFlightController.signal,
      },
    );

    inFlightController.abort();
    const abortedRes = await pending;
    expect(seenSignalAborted).toBe(true);
    expect(hangingFetch).toHaveBeenCalledTimes(1);
    expect(abortedRes.source).toBe('local');
    expect(abortedRes.fallbackReason).toBe('timeout');

    // Server path also forwards AbortSignal cleanly
    const serverAbort = new AbortController();
    let serverSignalAborted = false;
    let resolveServerFetchStarted!: () => void;
    const serverFetchStarted = new Promise<void>((r) => {
      resolveServerFetchStarted = r;
    });
    const serverHangingFetch = vi.fn((_url: unknown, init?: RequestInit) => {
      resolveServerFetchStarted();
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          serverSignalAborted = true;
          const err = new Error('The operation was aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    });

    const pendingServer = requestSeatmateCard(
      {
        ...baseCardInput,
        kind: 'session_reaction',
        sessionEvent: { id: 's1', title: 'OS review', minutes: 25, completed: true },
      },
      {
        byokKey: null,
        byokModel: AI_SEATMATE_DEFAULT_MODEL,
        canUseServer: true,
        supabaseUrl: 'https://proj.supabase.co',
        supabaseKey: 'pub-key',
        getAccessToken: async () => 'jwt-token',
        fetchImpl: serverHangingFetch as unknown as typeof fetch,
        signal: serverAbort.signal,
      },
    );

    await serverFetchStarted;
    serverAbort.abort();
    const abortedServerRes = await pendingServer;
    expect(serverSignalAborted).toBe(true);
    expect(serverHangingFetch).toHaveBeenCalledTimes(1);
    expect(abortedServerRes.source).toBe('local');
    expect(abortedServerRes.fallbackReason).toBe('timeout');
  });
});
