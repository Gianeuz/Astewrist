import { timingSafeEqual } from "node:crypto";
import { isVerifiedCvsuUser } from "../_shared/cvsu.ts";
import { bearer, edge } from "../_shared/http.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const HEARTBEAT_TIMEOUT_MS = 45_000;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const handler = edge(async (req: Request) => {
  const jwt = bearer(req);
  if (!jwt) return json({ error: "Unauthorized" }, 401);
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  // Scope sweep to authenticated user unless invoked by service_role
  let scopedUserId: string | null = null;
  const encoder = new TextEncoder();
  const supplied = encoder.encode(jwt),
    expected = encoder.encode(serviceRoleKey);
  if (
    !serviceRoleKey ||
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    const { data: userRes, error } = await admin.auth.getUser(jwt);
    if (error || !userRes?.user?.id || !isVerifiedCvsuUser(userRes.user)) {
      return json({ error: "Unauthorized" }, 401);
    }
    scopedUserId = userRes.user.id;
  }

  const cutoffIso = new Date(Date.now() - HEARTBEAT_TIMEOUT_MS).toISOString();
  let query = admin
    .from("pabantay_jobs")
    .select(
      "id, user_id, session_id, external_job_id, label, host_name, last_heartbeat_at",
    )
    .in("status", ["running", "finishing"])
    .lt("last_heartbeat_at", cutoffIso);

  if (scopedUserId) {
    query = query.eq("user_id", scopedUserId);
  }

  const { data: staleJobs, error } = await query;
  if (error) {
    return json({ error: error.message }, 500);
  }

  const updated: string[] = [];
  for (const job of staleJobs ?? []) {
    const { data: claimed, error: claimError } = await admin
      .from("pabantay_jobs")
      .update({
        status: "heartbeat_lost",
        error_summary: `No heartbeat from ${job.host_name} for >45s`,
      })
      .eq("id", job.id)
      .in("status", ["running", "finishing"])
      .lt("last_heartbeat_at", cutoffIso)
      .select("id")
      .maybeSingle();
    if (claimError) return json({ error: "Sweep failed" }, 500);
    if (!claimed) continue;

    const alert = await admin.from("pabantay_alerts").insert({
      user_id: job.user_id,
      session_id: job.session_id,
      job_id: job.id,
      pattern_id: "CONNECTION_LOST",
      title: "Laptop / SSH heartbeat lost",
      subtitle: `No heartbeat from ${job.host_name} during ${job.label}.`,
      confirm_label: "Checking error",
      escalation_stage: 3,
      status: "active",
    });

    const log = await admin.from("pabantay_activity_logs").insert({
      user_id: job.user_id,
      category: "devices",
      title: `Heartbeat lost: ${job.label}`,
      subtitle: `${job.host_name} stopped reporting heartbeats (>45s)`,
      severity: "critical",
      metadata: { jobId: job.external_job_id, hostName: job.host_name },
    });

    if (alert.error || log.error)
      console.error("Sweep insert failed", alert.error?.code, log.error?.code);
    updated.push(job.external_job_id);
  }

  return json({ ok: true, timedOutCount: updated.length, jobs: updated });
});
Deno.serve(handler);
