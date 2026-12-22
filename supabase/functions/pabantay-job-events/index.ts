import { bearer, edge } from "../_shared/http.ts";
import { isVerifiedCvsuUser } from "../_shared/cvsu.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const VALID_EVENTS = new Set([
  "job.started",
  "job.heartbeat",
  "job.progress",
  "job.finishing",
  "job.completed",
  "job.crashed",
  "job.cancelled",
]);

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

async function resolveUserFromAuth(
  admin: ReturnType<typeof createClient>,
  authHeader: string,
): Promise<{
  userId: string;
  authKind: "cli_token" | "jwt";
  tokenId?: string;
} | null> {
  const raw = authHeader;
  if (!raw) return null;

  if (raw.startsWith("pbt_")) {
    const hash = await sha256Hex(raw);
    const { data: tok } = await admin
      .from("pabantay_cli_tokens")
      .select("id, user_id, revoked_at")
      .eq("token_hash", hash)
      .maybeSingle();

    if (!tok || tok.revoked_at) return null;
    const { data: owner, error: ownerError } =
      await admin.auth.admin.getUserById(tok.user_id);
    if (ownerError || !isVerifiedCvsuUser(owner?.user)) return null;
    await admin
      .from("pabantay_cli_tokens")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", tok.id);

    return { userId: tok.user_id, authKind: "cli_token", tokenId: tok.id };
  }

  const { data: userRes, error } = await admin.auth.getUser(raw);
  if (error || !userRes?.user || !isVerifiedCvsuUser(userRes.user)) return null;
  return { userId: userRes.user.id, authKind: "jwt" };
}

export const handler = edge(async (req: Request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const auth = await resolveUserFromAuth(admin, bearer(req));
  if (!auth) {
    return json(
      { error: "Unauthorized. Provide a valid pbt_ CLI token or user JWT." },
      401,
    );
  }

  // GET -> CLI `astewrist status` check
  if (req.method === "GET") {
    const { data: activeJobs } = await admin
      .from("pabantay_jobs")
      .select(
        "external_job_id, label, command, host_name, status, progress_pct, last_heartbeat_at",
      )
      .eq("user_id", auth.userId)
      .in("status", ["running", "finishing"])
      .order("last_heartbeat_at", { ascending: false })
      .limit(10);

    return json({
      ok: true,
      userId: auth.userId,
      activeJobs: activeJobs ?? [],
    });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) ?? {};
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const event = String(payload.event ?? "");
  const jobId = String(payload.jobId ?? "").trim();
  const command = String(payload.command ?? "").trim();

  if (!VALID_EVENTS.has(event) || !jobId || !command) {
    return json(
      { error: "Missing or invalid required fields: jobId, event, command" },
      400,
    );
  }

  const label = String(payload.label ?? command).slice(0, 120);
  const hostName = String(payload.hostName ?? "dev-laptop").slice(0, 80);
  const progressPct =
    typeof payload.progressPct === "number"
      ? Math.max(0, Math.min(100, Math.round(payload.progressPct)))
      : event === "job.completed"
        ? 100
        : undefined;
  const etaSeconds =
    typeof payload.etaSeconds === "number" && payload.etaSeconds >= 0
      ? Math.round(payload.etaSeconds)
      : null;
  const exitCode =
    typeof payload.exitCode === "number" ? Math.round(payload.exitCode) : null;
  const laptopBatteryPct =
    typeof payload.laptopBatteryPct === "number"
      ? Math.max(0, Math.min(100, Math.round(payload.laptopBatteryPct)))
      : null;
  const errorSummary =
    typeof payload.errorSummary === "string"
      ? payload.errorSummary.slice(0, 500)
      : null;

  const statusMap: Record<string, string> = {
    "job.started": "running",
    "job.heartbeat": "running",
    "job.progress": (progressPct ?? 0) >= 90 ? "finishing" : "running",
    "job.finishing": "finishing",
    "job.completed": "completed",
    "job.crashed": "crashed",
    "job.cancelled": "cancelled",
  };
  const nextStatus = statusMap[event];
  const nowIso = new Date().toISOString();
  const isTerminal =
    event === "job.completed" ||
    event === "job.crashed" ||
    event === "job.cancelled";

  // Link to active Build / ML Watch session if one exists
  const { data: activeSession, error: sessionError } = await admin
    .from("pabantay_sessions")
    .select("id")
    .eq("user_id", auth.userId)
    .eq("mode", "build_ml_watch")
    .in("status", ["active", "alerting"])
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (sessionError) return json({ error: "Session lookup unavailable" }, 503);
  const upsertData: Record<string, unknown> = {
    user_id: auth.userId,
    session_id: activeSession?.id ?? null,
    external_job_id: jobId,
    command,
    label,
    host_name: hostName,
    status: nextStatus,
    eta_seconds: etaSeconds,
    exit_code: exitCode,
    laptop_battery_pct: laptopBatteryPct,
    error_summary: errorSummary,
    last_heartbeat_at: nowIso,
    ended_at: isTerminal ? nowIso : null,
  };
  if (progressPct !== undefined) {
    upsertData.progress_pct = progressPct;
  }

  const { data: jobRow, error: jobErr } = await admin
    .from("pabantay_jobs")
    .upsert(upsertData, { onConflict: "user_id,external_job_id" })
    .select("id, external_job_id, status, progress_pct")
    .single();

  if (jobErr) {
    return json({ error: jobErr.message }, 500);
  }

  async function record(table: string, row: Record<string, unknown>) {
    const { error } = await admin.from(table).insert(row);
    if (error) console.error("Milestone insert failed", table, error.code);
  }
  // Record Alerts + Activity Logs for significant milestones
  if (event === "job.started") {
    await record("pabantay_activity_logs", {
      user_id: auth.userId,
      category: "jobs",
      title: `Job started: ${label}`,
      subtitle: `${hostName} · ${command}`,
      severity: "info",
      metadata: { jobId, hostName },
    });
  } else if (event === "job.finishing") {
    await record("pabantay_alerts", {
      user_id: auth.userId,
      session_id: activeSession?.id ?? null,
      job_id: jobRow.id,
      pattern_id: "TIMER_JOB_WAKEUP",
      title: `Job finishing: ${label}`,
      subtitle: `${jobRow.progress_pct}% complete on ${hostName}.`,
      confirm_label: "I'm awake",
      escalation_stage: 1,
      status: "active",
    });
  } else if (event === "job.completed") {
    await record("pabantay_alerts", {
      user_id: auth.userId,
      session_id: activeSession?.id ?? null,
      job_id: jobRow.id,
      pattern_id: "TIMER_JOB_WAKEUP",
      title: `Job completed: ${label}`,
      subtitle: `Exited cleanly (code 0) on ${hostName}.`,
      confirm_label: "I'm awake",
      escalation_stage: 2,
      status: "active",
    });
    await record("pabantay_activity_logs", {
      user_id: auth.userId,
      category: "jobs",
      title: `Job completed: ${label}`,
      subtitle: `${hostName} · exit 0`,
      severity: "success",
      metadata: { jobId, hostName, exitCode: 0 },
    });
  } else if (event === "job.crashed") {
    await record("pabantay_alerts", {
      user_id: auth.userId,
      session_id: activeSession?.id ?? null,
      job_id: jobRow.id,
      pattern_id: "JOB_CRASH_ERROR",
      title: `Job crashed: ${label}`,
      subtitle: errorSummary ?? `Exit code ${exitCode ?? 1} on ${hostName}`,
      confirm_label: "Checking error",
      escalation_stage: 3,
      status: "active",
    });
    await record("pabantay_activity_logs", {
      user_id: auth.userId,
      category: "jobs",
      title: `Job crashed: ${label}`,
      subtitle: errorSummary ?? `Exit code ${exitCode ?? 1} on ${hostName}`,
      severity: "critical",
      metadata: { jobId, hostName, exitCode, errorSummary },
    });
  }

  // Push immediate Realtime Broadcast over Supabase REST Broadcast API for sub-second mobile delivery
  const normalizedEvent = {
    jobId,
    event,
    command,
    label,
    hostName,
    progressPct: jobRow.progress_pct,
    etaSeconds,
    exitCode,
    errorSummary,
    laptopBatteryPct,
    timestamp: nowIso,
  };

  try {
    await fetch(`${supabaseUrl}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          {
            topic: `pabantay:user:${auth.userId}`,
            event: "cli_job_event",
            payload: normalizedEvent,
          },
        ],
      }),
    });
  } catch {
    // Non-fatal: Postgres Changes replication also carries the persisted row
  }

  return json({ ok: true, job: jobRow, event: normalizedEvent });
}, true);
Deno.serve(handler);
