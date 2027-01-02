import {
  buildLocalSeatmateCard,
  buildLocalSeatmateReply,
  SeatmateCardSchema,
  type SeatmateCard,
  type SeatmateModel,
  type SeatmateSource,
} from '@astewrist/core';
import {
  AI_SEATMATE_DEFAULT_MODEL,
  SeatmateApiError,
  callGeminiSeatmate,
  validateGeminiApiKey,
  type SeatmateCardResult,
  type SeatmateChatResult,
  type SeatmateErrorCode,
  type SeatmateGenerateInput,
} from '../../../../supabase/functions/_shared/ai-seatmate';
import {
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
  getSupabaseClient,
  isSupabaseConfigured,
} from './supabase';

export interface SeatmateRoutingContext {
  byokKey: string | null;
  byokModel: SeatmateModel;
  canUseServer: boolean;
  fetchImpl?: typeof fetch;
  getAccessToken?: () => Promise<string | null>;
  supabaseUrl?: string;
  supabaseKey?: string;
  signal?: AbortSignal;
}

export interface SeatmateCardResponse {
  card: SeatmateCard;
  source: SeatmateSource;
  model?: SeatmateModel;
  fallbackReason?: SeatmateErrorCode;
  quotaWindow?: 'minute' | 'day';
}

export interface SeatmateChatResponse {
  reply: string;
  source: SeatmateSource;
  model?: SeatmateModel;
  fallbackReason?: SeatmateErrorCode;
  quotaWindow?: 'minute' | 'day';
}

export function resolveActiveSeatmateSource(params: {
  byokKey: string | null;
  canUseServer: boolean;
}): SeatmateSource {
  if (params.byokKey && params.byokKey.trim().length > 0) return 'byok';
  if (params.canUseServer && isSupabaseConfigured()) return 'server';
  return 'local';
}

async function defaultGetAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}

async function callServerEdgeFunction(
  input: SeatmateGenerateInput,
  ctx: SeatmateRoutingContext,
): Promise<{ model: SeatmateModel; result: SeatmateCardResult | SeatmateChatResult }> {
  const url = ctx.supabaseUrl ?? SUPABASE_URL;
  const key = ctx.supabaseKey ?? SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new SeatmateApiError('not_configured', 'Supabase is not configured');
  }
  const token = await (ctx.getAccessToken ? ctx.getAccessToken() : defaultGetAccessToken());
  if (!token) {
    throw new SeatmateApiError('unauthorized', 'No active session token');
  }

  const fetchImpl = ctx.fetchImpl ?? fetch;
  const externalSignal = ctx.signal;
  if (externalSignal?.aborted) {
    throw new SeatmateApiError('timeout', 'AI Seatmate request cancelled');
  }
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), 22_000);
  try {
    const endpoint = `${url}/functions/v1/pabantay-ai-coach`;
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      quotaWindow?: 'minute' | 'day';
      model?: SeatmateModel;
      result?: SeatmateCardResult | SeatmateChatResult;
    } | null;

    if (!res.ok || !data?.ok || !data.result) {
      if (res.status === 429) {
        throw new SeatmateApiError(
          data?.error === 'quota_exceeded' ? 'quota_exceeded' : 'rate_limited',
          'AI Seatmate rate limit reached',
          {
            status: 429,
            quotaWindow: data?.quotaWindow === 'minute' || data?.quotaWindow === 'day'
              ? data.quotaWindow
              : undefined,
          },
        );
      }
      if (res.status === 503 && data?.error === 'ai_not_configured') {
        throw new SeatmateApiError('not_configured', 'Server AI is not configured', { status: 503 });
      }
      if (res.status === 401) {
        throw new SeatmateApiError('unauthorized', 'Unauthorized', { status: 401 });
      }
      if (res.status === 403) {
        throw new SeatmateApiError('forbidden', 'Verified student account required', { status: 403 });
      }
      if (res.status === 422) {
        throw new SeatmateApiError('safety_blocked', 'Response blocked by safety filters', { status: 422 });
      }
      throw new SeatmateApiError('upstream', data?.error ?? `Edge function HTTP ${res.status}`, {
        status: res.status,
      });
    }

    return {
      model: data.model ?? AI_SEATMATE_DEFAULT_MODEL,
      result: data.result,
    };
  } catch (err) {
    if (err instanceof SeatmateApiError) throw err;
    const aborted =
      externalSignal?.aborted ||
      (err instanceof Error && (err.name === 'AbortError' || err.message.includes('aborted')));
    throw new SeatmateApiError(aborted ? 'timeout' : 'network', 'Could not reach AI Seatmate server');
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function requestSeatmateCard(
  input: SeatmateGenerateInput & { kind: 'checkin' | 'session_reaction' | 'quiz_reaction' },
  ctx: SeatmateRoutingContext,
): Promise<SeatmateCardResponse> {
  const trimmedKey = ctx.byokKey?.trim() || '';
  const fetchImpl = ctx.fetchImpl ?? fetch;

  // 1. Personal BYOK key takes highest precedence.
  if (trimmedKey) {
    try {
      const raw = await callGeminiSeatmate(trimmedKey, input, ctx.byokModel, fetchImpl, {
        signal: ctx.signal,
      });
      const parsed = SeatmateCardSchema.safeParse(raw);
      if (parsed.success) {
        return { card: parsed.data, source: 'byok', model: ctx.byokModel };
      }
      return {
        card: buildLocalSeatmateCard(input),
        source: 'local',
        fallbackReason: 'bad_response',
      };
    } catch (err) {
      const apiErr = err instanceof SeatmateApiError ? err : null;
      return {
        card: buildLocalSeatmateCard(input),
        source: 'local',
        fallbackReason: apiErr?.code ?? 'upstream',
        quotaWindow: apiErr?.quotaWindow,
      };
    }
  }

  // 2. Verified signed-in CvSU students use the Supabase Edge Function quota.
  const canUseServer = ctx.canUseServer && Boolean(ctx.supabaseUrl ?? SUPABASE_URL) && Boolean(ctx.supabaseKey ?? SUPABASE_PUBLISHABLE_KEY);
  if (canUseServer) {
    try {
      const { model, result } = await callServerEdgeFunction(input, ctx);
      const parsed = SeatmateCardSchema.safeParse(result);
      if (parsed.success) {
        return { card: parsed.data, source: 'server', model };
      }
      return {
        card: buildLocalSeatmateCard(input),
        source: 'local',
        fallbackReason: 'bad_response',
      };
    } catch (err) {
      const apiErr = err instanceof SeatmateApiError ? err : null;
      return {
        card: buildLocalSeatmateCard(input),
        source: 'local',
        fallbackReason: apiErr?.code ?? 'upstream',
        quotaWindow: apiErr?.quotaWindow,
      };
    }
  }

  // 3. Offline / Guest without BYOK deterministic fallback.
  return {
    card: buildLocalSeatmateCard(input),
    source: 'local',
  };
}

export async function requestSeatmateChat(
  input: SeatmateGenerateInput & { kind: 'chat'; userMessage: string },
  ctx: SeatmateRoutingContext,
): Promise<SeatmateChatResponse> {
  const trimmedKey = ctx.byokKey?.trim() || '';
  const fetchImpl = ctx.fetchImpl ?? fetch;

  if (trimmedKey) {
    try {
      const raw = (await callGeminiSeatmate(
        trimmedKey,
        input,
        ctx.byokModel,
        fetchImpl,
        { signal: ctx.signal },
      )) as SeatmateChatResult;
      if (typeof raw?.reply === 'string' && raw.reply.trim()) {
        return { reply: raw.reply.trim(), source: 'byok', model: ctx.byokModel };
      }
      return {
        reply: buildLocalSeatmateReply({
          tone: input.tone,
          locale: input.locale,
          nickname: input.nickname,
          studyGoal: input.studyGoal,
          snapshot: input.snapshot,
          userMessage: input.userMessage,
        }).reply,
        source: 'local',
        fallbackReason: 'bad_response',
      };
    } catch (err) {
      const apiErr = err instanceof SeatmateApiError ? err : null;
      return {
        reply: buildLocalSeatmateReply({
          tone: input.tone,
          locale: input.locale,
          nickname: input.nickname,
          studyGoal: input.studyGoal,
          snapshot: input.snapshot,
          userMessage: input.userMessage,
        }).reply,
        source: 'local',
        fallbackReason: apiErr?.code ?? 'upstream',
        quotaWindow: apiErr?.quotaWindow,
      };
    }
  }

  const canUseServer = ctx.canUseServer && Boolean(ctx.supabaseUrl ?? SUPABASE_URL) && Boolean(ctx.supabaseKey ?? SUPABASE_PUBLISHABLE_KEY);
  if (canUseServer) {
    try {
      const { model, result } = await callServerEdgeFunction(input, ctx);
      const reply = (result as SeatmateChatResult)?.reply;
      if (typeof reply === 'string' && reply.trim()) {
        return { reply: reply.trim(), source: 'server', model };
      }
      return {
        reply: buildLocalSeatmateReply({
          tone: input.tone,
          locale: input.locale,
          nickname: input.nickname,
          studyGoal: input.studyGoal,
          snapshot: input.snapshot,
          userMessage: input.userMessage,
        }).reply,
        source: 'local',
        fallbackReason: 'bad_response',
      };
    } catch (err) {
      const apiErr = err instanceof SeatmateApiError ? err : null;
      return {
        reply: buildLocalSeatmateReply({
          tone: input.tone,
          locale: input.locale,
          nickname: input.nickname,
          studyGoal: input.studyGoal,
          snapshot: input.snapshot,
          userMessage: input.userMessage,
        }).reply,
        source: 'local',
        fallbackReason: apiErr?.code ?? 'upstream',
        quotaWindow: apiErr?.quotaWindow,
      };
    }
  }

  return {
    reply: buildLocalSeatmateReply({
      tone: input.tone,
      locale: input.locale,
      nickname: input.nickname,
      studyGoal: input.studyGoal,
      snapshot: input.snapshot,
      userMessage: input.userMessage,
    }).reply,
    source: 'local',
  };
}

export async function testByokGeminiKey(
  apiKey: string,
  model: SeatmateModel = AI_SEATMATE_DEFAULT_MODEL,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true } | { ok: false; code: SeatmateErrorCode }> {
  return validateGeminiApiKey(apiKey, model, fetchImpl);
}
