import { it, vi, expect, beforeEach } from "vitest";
const { db, envOverrides } = vi.hoisted(() => {
  const envOverrides: Record<string, string | undefined> = {};
  vi.stubGlobal("Deno", {
    serve: vi.fn(),
    env: {
      get: (k: string) => {
        if (Object.prototype.hasOwnProperty.call(envOverrides, k)) {
          return envOverrides[k];
        }
        return k === "PABANTAY_ALLOWED_ORIGINS"
          ? "http://localhost:8081"
          : "test-secret";
      },
    },
  });
  return {
    envOverrides,
    db: {
      auth: { getUser: vi.fn(), admin: { getUserById: vi.fn() } },
      rpc: vi.fn(),
      from: vi.fn(),
    },
  };
});
vi.mock("jsr:@supabase/functions-js/edge-runtime.d.ts", () => ({}));
vi.mock("jsr:@supabase/supabase-js@2", () => ({ createClient: () => db }));
vi.mock("npm:pdf-lib@1.17.1", () => ({}));
import { handler as pair } from "./pabantay-cli-pair/index";
import { handler as jobs } from "./pabantay-job-events/index";
import { handler as pdf } from "./pabantay-reviewer-pdf/index";
import { handler as library } from "./pabantay-reviewer-library/index";
import { handler as sweep } from "./pabantay-heartbeat-sweep/index";
import { handler as aiCoach } from "./pabantay-ai-coach/index";
const user = {
  id: "me",
  email: "student@cvsu.edu.ph",
  email_confirmed_at: "verified",
};
const query = {
  select: vi.fn(),
  eq: vi.fn(),
  in: vi.fn(),
  lt: vi.fn(),
  order: vi.fn(),
  limit: vi.fn(),
  delete: vi.fn(),
  is: vi.fn(),
  insert: vi.fn(),
  maybeSingle: vi.fn(),
  upsert: vi.fn(),
  single: vi.fn(),
  update: vi.fn(),
  gt: vi.fn(),
};
beforeEach(() => {
  vi.resetAllMocks();
  for (const key of Object.keys(envOverrides)) delete envOverrides[key];
  vi.stubGlobal("fetch", vi.fn());
  for (const fn of Object.values(query)) fn.mockReturnValue(query);
  db.from.mockReturnValue(query);
  db.auth.getUser.mockResolvedValue({ data: { user } });
  db.auth.admin.getUserById.mockResolvedValue({ data: { user } });
  db.rpc.mockResolvedValue({ data: true });
});
function request(
  authorization = "Bearer student",
  body: object = { action: "create", file: "a.pdf" },
  origin = "https://pabantay.vercel.app",
) {
  return new Request("https://example.org", {
    method: "POST",
    headers: { authorization, origin },
    body: JSON.stringify(body),
  });
}
for (const [name, fn] of Object.entries({ pair, jobs, pdf, library, sweep, aiCoach })) {
  it(name + " restricts origins and accepts configured preflight", async () => {
    expect((await fn(request("", {}, "https://evil.example"))).status).toBe(
      403,
    );
    for (const origin of [
      "http://localhost:8081",
      "https://pabantay.vercel.app",
      "https://astewrist.vercel.app",
    ]) {
      const res = await fn(
        new Request("http://test", { method: "OPTIONS", headers: { origin } }),
      );
      expect(res.headers.get("access-control-allow-origin")).toBe(origin);
    }
  });
  it(name + " rejects absent, malformed and invalid credentials", async () => {
    for (const token of ["", "Bearer ", "Basic abc", "Bearer a b"])
      expect((await fn(request(token))).status).toBe(401);
    expect(
      (
        await fn(
          new Request("http://test", {
            method: "POST",
            body: JSON.stringify({ action: "create" }),
          }),
        )
      ).status,
    ).toBe(401);
    db.rpc.mockResolvedValue({ error: {} });
    db.auth.getUser.mockResolvedValue({ data: { user: null }, error: {} });
    expect((await fn(request())).status).toBe(
      fn === pdf || fn === library || fn === aiCoach ? 403 : 401,
    );
    expect(db.from).not.toHaveBeenCalled();
  });
}
it("denies unconfirmed users and revoked CLI tokens", async () => {
  db.auth.getUser.mockResolvedValue({
    data: { user: { ...user, email_confirmed_at: null } },
  });
  for (const fn of [pair, sweep, jobs])
    expect((await fn(request())).status).toBe(fn === pair ? 403 : 401);
  query.maybeSingle.mockResolvedValue({ data: { revoked_at: "now" } });
  expect((await jobs(request("Bearer pbt_test"))).status).toBe(401);
});
it("only service credentials allow global sweep", async () => {
  await sweep(request("Bearer test-secret"));
  expect(query.eq).not.toHaveBeenCalled();
  await sweep(request());
  expect(query.eq).toHaveBeenCalledWith("user_id", "me");
});
it("throttles before PDF download and fails closed", async () => {
  db.rpc
    .mockResolvedValueOnce({ data: "me" })
    .mockResolvedValueOnce({ data: false });
  expect((await pdf(request())).status).toBe(429);
  db.rpc
    .mockResolvedValueOnce({ data: "me" })
    .mockResolvedValueOnce({ error: {} });
  expect((await pdf(request())).status).toBe(503);
  db.auth.getUser.mockResolvedValue({ data: { user: null }, error: {} });
  expect((await pdf(request())).status).toBe(403);
});
it("makes exchange errors indistinguishable, including throttling and consume races", async () => {
  const check = async (code = "123456") => {
    const res = await pair(request("", { action: "exchange", code }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: "Invalid or expired pairing code",
    });
  };
  await check("bad");
  db.rpc.mockResolvedValueOnce({ data: false });
  await check();
  db.rpc
    .mockResolvedValueOnce({ data: true })
    .mockResolvedValueOnce({ data: false });
  await check();
  expect(query.select).not.toHaveBeenCalled();
  for (const row of [
    null,
    { consumed_at: "now" },
    { expires_at: "2000-01-01" },
    { expires_at: "2099-01-01" },
  ]) {
    query.maybeSingle
      .mockResolvedValueOnce({ data: row })
      .mockResolvedValue({ data: null });
    await check();
  }
  db.auth.admin.getUserById.mockResolvedValue({ data: {} });
  query.maybeSingle.mockResolvedValue({ data: {} });
  await check();
  expect(db.rpc).toHaveBeenCalledWith(
    "pabantay_take_request",
    expect.objectContaining({ ceiling: 5 }),
  );
});
it("bounds collision retries", async () => {
  query.insert.mockResolvedValue({ error: { code: "23505" } });
  expect((await pair(request())).status).toBe(503);
  expect(query.insert).toHaveBeenCalledTimes(4);
});
it.each([null, { id: "build" }])(
  "binds only active Build sessions %j",
  async (data) => {
    query.maybeSingle.mockResolvedValue({ data });
    query.single.mockResolvedValue({ data: { id: "job" } });
    await jobs(
      request(undefined, {
        event: "job.completed",
        jobId: "abc",
        command: "test",
      }),
    );
    expect(query.eq).toHaveBeenCalledWith("mode", "build_ml_watch");
    expect(query.in).toHaveBeenCalledWith("status", ["active", "alerting"]);
    expect(query.upsert.mock.calls[0][0].session_id).toBe(data?.id ?? null);
  },
);
it("rejects unknown and ineligible CLI owners", async () => {
  for (const data of [null, { user_id: "me" }]) {
    query.maybeSingle.mockResolvedValue({ data });
    db.auth.admin.getUserById.mockResolvedValue({
      data: { user: { ...user, email: "other@example.org" } },
    });
    expect((await jobs(request("Bearer pbt_test"))).status).toBe(401);
  }
});
it("does not drop the session link on transient lookup failure", async () => {
  query.maybeSingle.mockResolvedValue({ error: {} });
  expect(
    (
      await jobs(
        request(undefined, {
          event: "job.started",
          jobId: "abc",
          command: "test",
        }),
      )
    ).status,
  ).toBe(503);
  expect(query.upsert).not.toHaveBeenCalled();
});
it("reports both failed milestone writes", async () => {
  const logger = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    query.maybeSingle.mockResolvedValue({ data: null });
    query.single.mockResolvedValue({ data: { id: "job" } });
    query.insert.mockResolvedValue({ error: { code: "failed" } });
    await jobs(
      request(undefined, {
        event: "job.crashed",
        jobId: "abc",
        command: "test",
      }),
    );
    expect(logger).toHaveBeenCalledTimes(2);
  } finally {
    logger.mockRestore();
  }
});
it("denies a mismatched PDF identity before watermarking", async () => {
  db.rpc.mockResolvedValue({ data: "someone else" });
  expect((await pdf(request())).status).toBe(403);
  expect(db.rpc).toHaveBeenCalledOnce();
});

it("withholds the library until the current student is approved", async () => {
  db.rpc.mockResolvedValueOnce({ data: null });
  const locked = await library(request());
  expect(locked.status).toBe(403);
  expect(await locked.json()).not.toHaveProperty("library");
  db.rpc.mockResolvedValueOnce({ data: user.id });
  const res = await library(request());
  expect(db.rpc).toHaveBeenCalledWith("pabantay_reviewer_reader");
  expect(res.headers.get("Cache-Control")).toContain("no-store");
  const data = await res.json();
  expect(data.reader).toBe(user.id);
  expect(data.library.lessonData).toHaveLength(56);
});

const validAiBody = {
  kind: "checkin",
  tone: "friendly",
  locale: "en",
  nickname: "Gia",
  studyGoal: "Pass OS midterms",
  model: "gemini-helium", // Client attempt should be ignored and pinned server-side
  snapshot: {
    dateKey: "2027-01-02",
    timeOfDay: "morning",
    focusMinutesToday: 30,
    focusGoalMinutes: 60,
    focusMinutesYesterday: 45,
    focusMinutes7d: 180,
    streakDays: 3,
    sessionsCompletedToday: 1,
    sessionsCompleted7d: 6,
    recentSessions: [{ title: "OS review", minutes: 30, completed: true }],
    studyAvailable: false,
  },
};

it("aiCoach rejects unverified users with 403 before quota", async () => {
  db.rpc.mockResolvedValueOnce({ data: false });
  const res = await aiCoach(request("Bearer student", validAiBody));
  expect(res.status).toBe(403);
  expect(res.headers.get("Cache-Control")).toContain("no-store");
  expect(db.rpc).toHaveBeenCalledTimes(1);
  expect(db.rpc).toHaveBeenCalledWith("pabantay_verified_student");
});

it("aiCoach returns 503 before consuming quota when GEMINI_API_KEY is missing", async () => {
  envOverrides.GEMINI_API_KEY = "";
  const res = await aiCoach(request("Bearer student", validAiBody));
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ error: "ai_not_configured" });
  expect(db.rpc).toHaveBeenCalledTimes(1); // Only pabantay_verified_student, no quota burned
});

it("aiCoach enforces burst limit first without burning daily quota, and enforces daily cap", async () => {
  db.rpc
    .mockResolvedValueOnce({ data: true }) // verified
    .mockResolvedValueOnce({ data: false }); // burst 5/min exceeded
  const burstRes = await aiCoach(request("Bearer student", validAiBody));
  expect(burstRes.status).toBe(429);
  expect(await burstRes.json()).toEqual({
    error: "quota_exceeded",
    quotaWindow: "minute",
  });
  expect(db.rpc).toHaveBeenCalledTimes(2);
  expect(db.rpc).toHaveBeenLastCalledWith("pabantay_take_request", {
    bucket: "ai:min:me",
    ceiling: 5,
    window_seconds: 60,
  });

  db.rpc.mockReset();
  db.rpc
    .mockResolvedValueOnce({ data: true }) // verified
    .mockResolvedValueOnce({ data: true }) // burst ok
    .mockResolvedValueOnce({ data: false }); // daily 25/day exceeded
  const dailyRes = await aiCoach(request("Bearer student", validAiBody));
  expect(dailyRes.status).toBe(429);
  expect(await dailyRes.json()).toEqual({
    error: "quota_exceeded",
    quotaWindow: "day",
  });
  expect(db.rpc).toHaveBeenCalledTimes(3);
  expect(db.rpc).toHaveBeenLastCalledWith(
    "pabantay_take_request",
    expect.objectContaining({
      bucket: expect.stringMatching(/^ai:day:me:\d{4}-\d{2}-\d{2}$/),
      ceiling: 25,
      window_seconds: 86400,
    }),
  );
});

it("aiCoach rejects oversized payloads with 413 including chunked streams without content-length", async () => {
  const huge = { ...validAiBody, studyGoal: "x".repeat(20_000) };
  const res = await aiCoach(request("Bearer student", huge));
  expect(res.status).toBe(413);
  expect(res.headers.get("Cache-Control")).toContain("no-store");

  // Chunked stream without Content-Length header
  const encoder = new TextEncoder();
  let chunksEmitted = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      chunksEmitted += 1;
      if (chunksEmitted <= 20) {
        controller.enqueue(encoder.encode("a".repeat(4096)));
      } else {
        controller.close();
      }
    },
  });
  const chunkedReq = new Request("http://localhost/fn", {
    method: "POST",
    headers: {
      Origin: "http://localhost:8081",
      Authorization: "Bearer student",
      "Content-Type": "application/json",
    },
    body: stream,
    // @ts-expect-error Node/Undici duplex streaming request init
    duplex: "half",
  });
  const streamRes = await aiCoach(chunkedReq);
  expect(streamRes.status).toBe(413);
  expect(chunksEmitted).toBeLessThan(20); // Cancelled early without buffering whole stream
});

it("aiCoach server-pins gemini-3.5-flash-lite and returns structured cards & chat replies", async () => {
  const mockFetch = vi.mocked(fetch);
  mockFetch.mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        candidates: [
          {
            finishReason: "STOP",
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    headline: "Strong morning start",
                    message: "You logged 30 min of focus today, halfway to your 60 min goal.",
                    highlight: "30/60 min · 3-day streak",
                    suggestedAction: "Run one 25-min Deep Work block next.",
                    memoryNote: "Prefers morning OS review blocks.",
                  }),
                },
              ],
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    ),
  );

  const cardRes = await aiCoach(request("Bearer student", validAiBody));
  expect(cardRes.status).toBe(200);
  expect(cardRes.headers.get("Cache-Control")).toBe("private, no-store");
  const cardJson = await cardRes.json();
  expect(cardJson.ok).toBe(true);
  expect(cardJson.model).toBe("gemini-3.5-flash-lite");
  expect(cardJson.kind).toBe("checkin");
  expect(cardJson.result.headline).toBe("Strong morning start");
  expect(mockFetch).toHaveBeenCalledTimes(1);
  const [calledUrl, calledInit] = mockFetch.mock.calls[0];
  expect(String(calledUrl)).toContain("/models/gemini-3.5-flash-lite:generateContent");
  expect(String(calledUrl)).not.toContain("key=");
  expect((calledInit?.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-secret");
  const upstreamBody = JSON.parse(String(calledInit?.body));
  expect(upstreamBody.generationConfig.thinkingConfig).toEqual({ thinkingLevel: "MINIMAL" });

  // Chat request
  mockFetch.mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        candidates: [
          {
            finishReason: "STOP",
            content: {
              parts: [{ text: "Let us tackle a quick 25-minute OS block next!" }],
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    ),
  );
  const chatRes = await aiCoach(
    request("Bearer student", {
      ...validAiBody,
      kind: "chat",
      userMessage: "What should I study next?",
    }),
  );
  expect(chatRes.status).toBe(200);
  const chatJson = await chatRes.json();
  expect(chatJson.ok).toBe(true);
  expect(chatJson.kind).toBe("chat");
  expect(chatJson.result.reply).toContain("25-minute OS block");
});
