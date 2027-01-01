import { it, vi, expect, beforeEach } from "vitest";
const db = vi.hoisted(() => {
  vi.stubGlobal("Deno", {
    serve: vi.fn(),
    env: {
      get: (k: string) =>
        k === "PABANTAY_ALLOWED_ORIGINS"
          ? "http://localhost:8081"
          : "test-secret",
    },
  });
  return {
    auth: { getUser: vi.fn(), admin: { getUserById: vi.fn() } },
    rpc: vi.fn(),
    from: vi.fn(),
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
for (const [name, fn] of Object.entries({ pair, jobs, pdf, library, sweep })) {
  it(name + " restricts origins and accepts configured preflight", async () => {
    expect((await fn(request("", {}, "https://evil.example"))).status).toBe(
      403,
    );
    for (const origin of [
      "http://localhost:8081",
      "https://pabantay.vercel.app",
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
    expect((await fn(request())).status).toBe(fn === pdf || fn === library ? 403 : 401);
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
