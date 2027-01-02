import { bearer, edge } from "../_shared/http.ts";
import { isVerifiedCvsuUser } from "../_shared/cvsu.ts";
import {
  AI_SEATMATE_DEFAULT_MODEL,
  AI_SEATMATE_MAX_PAYLOAD_BYTES,
  AI_SEATMATE_SERVER_LIMITS,
  SeatmateApiError,
  callGeminiSeatmate,
  sanitizeSeatmateInput,
} from "../_shared/ai-seatmate.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const RESPONSE_HEADERS = { "Cache-Control": "private, no-store" };

function respond(body: unknown, status = 200) {
  return Response.json(body, { status, headers: RESPONSE_HEADERS });
}

async function readBoundedText(
  req: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; reason: "too_large" | "read_error" }> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { ok: false, reason: "too_large" };
    }
  }

  if (!req.body) {
    try {
      const text = await req.text();
      if (new TextEncoder().encode(text).byteLength > maxBytes) {
        return { ok: false, reason: "too_large" };
      }
      return { ok: true, text };
    } catch {
      return { ok: false, reason: "read_error" };
    }
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: "too_large" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: "read_error" };
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(merged) };
}

export const handler = edge(async (req: Request) => {
  if (req.method !== "POST") return respond({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization || !bearer(req)) {
    return respond({ error: "unauthorized" }, 401);
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });

  // PostgREST verifies the caller's JWT and checks the live verified CvSU student policy.
  const verified = await caller.rpc("pabantay_verified_student");
  if (verified.error || !verified.data) {
    return respond({ error: "forbidden" }, 403);
  }

  const { data: authData, error: authError } = await caller.auth.getUser();
  const user = authData.user;
  if (authError || !user?.id || !isVerifiedCvsuUser(user)) {
    return respond({ error: "forbidden" }, 403);
  }

  // Enforce strict streaming payload size cap before JSON parsing.
  const bodyRead = await readBoundedText(req, AI_SEATMATE_MAX_PAYLOAD_BYTES);
  if (!bodyRead.ok) {
    if (bodyRead.reason === "too_large") {
      return respond({ error: "payload_too_large" }, 413);
    }
    return respond({ error: "bad_request" }, 400);
  }
  const rawText = bodyRead.text;

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawText);
  } catch {
    return respond({ error: "bad_request" }, 400);
  }

  let sanitized;
  try {
    sanitized = sanitizeSeatmateInput(parsedBody);
  } catch (err) {
    if (err instanceof SeatmateApiError) {
      return respond({ error: err.code }, err.status ?? 400);
    }
    return respond({ error: "bad_request" }, 400);
  }

  // Check server API key before consuming user quota.
  const serverKey = (Deno.env.get("GEMINI_API_KEY") ?? "").trim();
  if (!serverKey) {
    return respond({ error: "ai_not_configured" }, 503);
  }

  const service = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // Burst guard first so rapid retries do not burn the student's daily quota.
  const burst = await service.rpc("pabantay_take_request", {
    bucket: "ai:min:" + user.id,
    ceiling: AI_SEATMATE_SERVER_LIMITS.perMinute,
    window_seconds: 60,
  });
  if (burst.error) return respond({ error: "quota_unavailable" }, 503);
  if (!burst.data) {
    return respond({ error: "quota_exceeded", quotaWindow: "minute" }, 429);
  }

  const utcDate = new Date().toISOString().slice(0, 10);
  const daily = await service.rpc("pabantay_take_request", {
    bucket: "ai:day:" + user.id + ":" + utcDate,
    ceiling: AI_SEATMATE_SERVER_LIMITS.perDay,
    window_seconds: 86400,
  });
  if (daily.error) return respond({ error: "quota_unavailable" }, 503);
  if (!daily.data) {
    return respond({ error: "quota_exceeded", quotaWindow: "day" }, 429);
  }

  // Always server-pin the model regardless of client payload.
  const model = AI_SEATMATE_DEFAULT_MODEL;
  try {
    const result = await callGeminiSeatmate(serverKey, sanitized, model);
    return respond({
      ok: true,
      model,
      kind: sanitized.kind,
      result,
    });
  } catch (err) {
    if (err instanceof SeatmateApiError) {
      if (err.code === "rate_limited") {
        return respond({ error: "rate_limited" }, 429);
      }
      if (err.code === "safety_blocked") {
        return respond({ error: "safety_blocked" }, 422);
      }
      if (err.code === "invalid_key") {
        return respond({ error: "ai_not_configured" }, 503);
      }
      if (err.code === "timeout") {
        return respond({ error: "timeout" }, 504);
      }
      if (err.code === "bad_request") {
        return respond({ error: "bad_request" }, 400);
      }
      return respond({ error: err.code }, 502);
    }
    return respond({ error: "upstream" }, 502);
  }
});

Deno.serve(handler);
