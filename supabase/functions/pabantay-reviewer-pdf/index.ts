import { bearer, edge } from "../_shared/http.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { degrees, PDFDocument, rgb, StandardFonts } from "npm:pdf-lib@1.17.1";

export const handler = edge(async (req: Request) => {
  const headers = { "Cache-Control": "no-store" };
  const fail = (status: number) =>
    Response.json({ error: "PDF unavailable" }, { status, headers });
  if (req.method !== "POST") return fail(405);
  const authorization = req.headers.get("Authorization");
  if (!authorization || !bearer(req)) return fail(401);
  const body = await req.json().catch(() => null);
  if (typeof body?.file !== "string" || !/^[a-z0-9-]+\.pdf$/.test(body.file))
    return fail(400);

  const url = Deno.env.get("SUPABASE_URL")!;
  // PostgREST verifies the caller's JWT. The RPC also verifies their live session and profile.
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const access = await caller.rpc("pabantay_pdf_reader");
  if (access.error || !access.data) return fail(403);
  const { data: authData, error: authError } = await caller.auth.getUser();
  const email = authData.user?.email?.trim().toLowerCase();
  if (authError || !email || authData.user?.id !== access.data)
    return fail(403);

  const signer = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const quota = await signer.rpc("pabantay_take_request", {
    bucket: "pdf:" + access.data,
    ceiling: 3,
    window_seconds: 60,
  });
  if (quota.error) return fail(503);
  if (!quota.data) return fail(429);
  const { data: source, error } = await signer.storage
    .from("pabantay_reviewer")
    .download("third-year-second-sem/" + body.file);
  if (error || !source) return fail(404);
  // Every page carries the authenticated reader's identity so a captured or saved copy
  // remains attributable. The original stays private in storage.
  let protectedPdf: Uint8Array;
  try {
    const pdf = await PDFDocument.load(await source.arrayBuffer());
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const accessedAt =
      new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";
    const watermark = `${email} · ${accessedAt}`;
    for (const page of pdf.getPages()) {
      const { width, height } = page.getSize();
      for (let y = -20; y < height + 100; y += 190) {
        for (let x = -30; x < width + 240; x += 330) {
          page.drawText(watermark, {
            x,
            y,
            size: 13,
            font,
            rotate: degrees(32),
            color: rgb(0.12, 0.28, 0.5),
            opacity: 0.2,
          });
        }
      }
    }
    protectedPdf = await pdf.save();
  } catch {
    return fail(422);
  }
  // Record only the object name. Never store a URL or release an unlogged document.
  const logged = await signer.rpc("pabantay_record_pdf_link", {
    reader: access.data,
    filename: body.file,
  });
  if (logged.error) return fail(logged.error.code === "42501" ? 403 : 503);
  return new Response(protectedPdf, {
    headers: {
      ...headers,
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${body.file}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
});
Deno.serve(handler);
