import { isVerifiedCvsuUser } from "../_shared/cvsu.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomHex(byteLen: number): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generate6DigitCode(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  let body: { action?: string; code?: string; label?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  // Action 1: Mobile app creates a short-lived 6-digit pairing code
  if (body.action === "create") {
    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!jwt) {
      return json({ error: "Missing user bearer token" }, 401);
    }

    const { data: userRes, error: authErr } = await admin.auth.getUser(jwt);
    if (authErr || !userRes?.user) {
      return json({ error: "Invalid user session" }, 401);
    }

    if (!isVerifiedCvsuUser(userRes.user)) {
      return json({ error: "A verified @cvsu.edu.ph account is required." }, 403);
    }
    const userId = userRes.user.id;
    const code = generate6DigitCode();
    const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();

    // Clean up old unconsumed codes for this user
    await admin
      .from("pabantay_cli_pairing_codes")
      .delete()
      .eq("user_id", userId)
      .is("consumed_at", null);

    const { error: insertErr } = await admin.from("pabantay_cli_pairing_codes").insert({
      code,
      user_id: userId,
      expires_at: expiresAt,
    });

    if (insertErr) {
      return json({ error: insertErr.message }, 500);
    }

    return json({ code, expiresAt });
  }

  // Action 2: Laptop CLI exchanges 6-digit code for a scoped `pbt_` bearer token
  if (body.action === "exchange") {
    const rawCode = String(body.code ?? "").replace(/\s+/g, "");
    if (!/^\d{6}$/.test(rawCode)) {
      return json({ error: "Pairing code must be 6 digits" }, 400);
    }

    const label = String(body.label ?? "dev-laptop").slice(0, 64);

    const { data: row, error: fetchErr } = await admin
      .from("pabantay_cli_pairing_codes")
      .select("code, user_id, expires_at, consumed_at")
      .eq("code", rawCode)
      .maybeSingle();

    if (fetchErr || !row) {
      return json({ error: "Invalid pairing code" }, 404);
    }
    const { data: owner } = await admin.auth.admin.getUserById(row.user_id);
    if (!isVerifiedCvsuUser(owner?.user)) {
      return json({ error: "A verified @cvsu.edu.ph account is required." }, 403);
    }
    if (row.consumed_at) {
      return json({ error: "Pairing code already used" }, 409);
    }
    if (new Date(row.expires_at).getTime() < Date.now()) {
      return json({ error: "Pairing code expired — generate a new code in Settings" }, 410);
    }

    // Atomically mark code consumed
    const { data: consumed } = await admin
      .from("pabantay_cli_pairing_codes")
      .update({ consumed_at: new Date().toISOString() })
      .eq("code", rawCode)
      .is("consumed_at", null)
      .select("code")
      .maybeSingle();

    if (!consumed) {
      return json({ error: "Pairing code already used" }, 409);
    }

    const rawToken = `pbt_${randomHex(24)}`;
    const tokenHash = await sha256Hex(rawToken);
    const tokenPrefix = rawToken.slice(0, 12);

    const { error: tokenErr } = await admin.from("pabantay_cli_tokens").insert({
      user_id: row.user_id,
      label,
      token_hash: tokenHash,
      token_prefix: tokenPrefix,
    });

    if (tokenErr) {
      return json({ error: tokenErr.message }, 500);
    }

    await admin.from("pabantay_activity_logs").insert({
      user_id: row.user_id,
      category: "devices",
      title: `Paired CLI host: ${label}`,
      subtitle: `Token ${tokenPrefix}... authorized for astewrist run`,
      severity: "success",
      metadata: { label, tokenPrefix },
    });

    return json({
      token: rawToken,
      tokenPrefix,
      userId: row.user_id,
      label,
      eventsEndpoint: `${supabaseUrl}/functions/v1/pabantay-job-events`,
    });
  }

  return json({ error: "Unsupported action. Expected 'create' or 'exchange'." }, 400);
});
