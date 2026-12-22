import { bearer, edge } from "../_shared/http.ts";
import { isVerifiedCvsuUser } from "../_shared/cvsu.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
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

export const handler = edge(async (req: Request) => {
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
    body = (await req.json()) ?? {};
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  // Action 1: Mobile app creates a short-lived 6-digit pairing code
  if (body.action === "create") {
    const jwt = bearer(req);
    if (!jwt) {
      return json({ error: "Missing user bearer token" }, 401);
    }

    const { data: userRes, error: authErr } = await admin.auth.getUser(jwt);
    if (authErr || !userRes?.user) {
      return json({ error: "Invalid user session" }, 401);
    }

    if (!isVerifiedCvsuUser(userRes.user)) {
      return json(
        { error: "A verified @cvsu.edu.ph account is required." },
        403,
      );
    }
    const userId = userRes.user.id;

    const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();

    // Clean up old unconsumed codes for this user
    await admin
      .from("pabantay_cli_pairing_codes")
      .delete()
      .eq("user_id", userId)
      .is("consumed_at", null);

    for (let attempt = 0; attempt < 4; attempt++) {
      const code = generate6DigitCode();
      const { error: insertErr } = await admin
        .from("pabantay_cli_pairing_codes")
        .insert({
          code,
          user_id: userId,
          expires_at: expiresAt,
        });

      if (insertErr?.code === "23505") continue;
      if (insertErr) {
        return json({ error: insertErr.message }, 500);
      }

      return json({ code, expiresAt });
    }
    return json({ error: "Pairing unavailable" }, 503);
  }

  // Action 2: Laptop CLI exchanges 6-digit code for a scoped `pbt_` bearer token
  if (body.action === "exchange") {
    const rawCode = String(body.code ?? "").replace(/\s+/g, "");
    const invalid = () =>
      json({ error: "Invalid or expired pairing code" }, 400);
    const source =
      req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
      "unknown";
    const rate = await admin.rpc("pabantay_take_request", {
      bucket: "ip:" + (await sha256Hex(source)),
      ceiling: 12,
      window_seconds: 60,
    });
    if (rate.error || !rate.data) return invalid();
    if (/^\d{6}$/.test(rawCode)) {
      // Reserve before lookup so concurrent guesses cannot bypass the five-attempt cap.
      const limit = await admin.rpc("pabantay_take_request", {
        bucket: "code:" + (await sha256Hex(rawCode)),
        ceiling: 5,
        window_seconds: 600,
      });
      if (limit.error || !limit.data) return invalid();
    }
    if (!/^\d{6}$/.test(rawCode)) {
      return invalid();
    }

    const label = String(body.label ?? "dev-laptop").slice(0, 64);

    const { data: row, error: fetchErr } = await admin
      .from("pabantay_cli_pairing_codes")
      .select("code, user_id, expires_at, consumed_at")
      .eq("code", rawCode)
      .maybeSingle();

    if (fetchErr || !row) {
      return invalid();
    }
    const { data: owner, error: ownerError } =
      await admin.auth.admin.getUserById(row.user_id);
    if (ownerError || !isVerifiedCvsuUser(owner?.user)) {
      return invalid();
    }
    if (row.consumed_at) {
      return invalid();
    }
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      return invalid();
    }

    // Atomically mark code consumed
    const { data: consumed } = await admin
      .from("pabantay_cli_pairing_codes")
      .update({ consumed_at: new Date().toISOString() })
      .eq("code", rawCode)
      .eq("user_id", row.user_id)
      .gt("expires_at", new Date().toISOString())
      .is("consumed_at", null)
      .select("code")
      .maybeSingle();

    if (!consumed) {
      return invalid();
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

  return json(
    { error: "Unsupported action. Expected 'create' or 'exchange'." },
    400,
  );
});
Deno.serve(handler);
