import { bearer, edge } from "../_shared/http.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { lessonData } from "./lessons.ts";
import { practice, accepted } from "./practice.ts";
import { scenarios } from "./scenarios.ts";

export const handler = edge(async (req: Request) => {
  const headers = { "Cache-Control": "private, no-store" };
  const fail = (status: number) =>
    Response.json({ error: "Reviewer unavailable" }, { status, headers });
  if (!bearer(req)) return fail(401);

  // PostgREST validates the caller's JWT. The reader RPC requires a live
  // verified CvSU session with an approved admin decision.
  const caller = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    {
      global: { headers: { Authorization: req.headers.get("Authorization")! } },
      auth: { persistSession: false },
    },
  );
  const { data: reader, error } = await caller.rpc("pabantay_reviewer_reader");
  if (error || !reader) return fail(403);
  return Response.json({
    reader,
    library: { lessonData, practice, accepted, scenarios },
  }, { headers });
});

Deno.serve(handler);
