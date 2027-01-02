export function bearer(req: Request) {
  return (
    /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1] ?? ""
  );
}

export function edge(
  handler: (req: Request) => Promise<Response>,
  get = false,
) {
  return async (req: Request) => {
    const origin = req.headers.get("origin");
    const allowed = [
      "https://pabantay.vercel.app",
      "https://astewrist.vercel.app",
      ...(Deno.env.get("PABANTAY_ALLOWED_ORIGINS") ?? "")
        .split(",")
        .map((s) => s.trim()),
    ];
    if (origin !== null && (!origin || !allowed.includes(origin)))
      return new Response(null, { status: 403 });
    const response =
      req.method === "OPTIONS"
        ? new Response(null, { status: 204 })
        : req.method === "POST" || (get && req.method === "GET")
          ? await handler(req)
          : new Response(null, { status: 405 });
    response.headers.set("Vary", "Origin");
    if (origin) response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set(
      "Access-Control-Allow-Headers",
      "authorization, x-client-info, apikey, content-type",
    );
    response.headers.set(
      "Access-Control-Allow-Methods",
      get ? "GET, POST, OPTIONS" : "POST, OPTIONS",
    );
    return response;
  };
}
