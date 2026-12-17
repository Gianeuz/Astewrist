import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  const fail = (status: number) => Response.json({ error: "PDF unavailable" }, { status, headers });
  if (req.method !== "POST") return fail(405);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return fail(401);
  const body = await req.json().catch(() => null);
  if (typeof body?.file !== "string" || !/^[a-z0-9-]+\.pdf$/.test(body.file)) return fail(400);

  const url = Deno.env.get("SUPABASE_URL")!;
  // PostgREST verifies the caller's JWT. The RPC also verifies their live session and profile.
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const access = await caller.rpc("pabantay_pdf_reader");
  if (access.error || !access.data) return fail(403);

  const signer = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data, error } = await signer.storage.from("pabantay_reviewer")
    .createSignedUrl("third-year-second-sem/" + body.file, 60);
  if (error) return fail(404);
  // Record only the object name. Never store a signed URL or release an unlogged link.
  const logged = await signer.rpc("pabantay_record_pdf_link", {
    reader: access.data,
    filename: body.file,
  });
  if (logged.error) return fail(logged.error.code === "42501" ? 403 : 503);
  return Response.json({ signedUrl: data.signedUrl }, { headers });
});
