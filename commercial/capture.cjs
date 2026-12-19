const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../apps/mobile/dist");
const server = require("node:http").createServer((req, res) => {
  const file = path.join(root, new URL(req.url, "http://localhost").pathname);
  const ext = path.extname(file);
  res.setHeader(
    "Content-Type",
    {
      ".js": "application/javascript",
      ".css": "text/css",
      ".ttf": "font/ttf",
      ".png": "image/png",
      ".webp": "image/webp",
      ".wav": "audio/wav",
    }[ext] || "text/html",
  );
  fs.createReadStream(ext ? file : path.join(root, "index.html"))
    .on("error", () => res.end())
    .pipe(res);
});
(async () => {
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      serviceWorkers: "block",
    });
    await page.route("**/*", (r) =>
      r
        .request()
        .url()
        .startsWith(base + "/")
        ? r.continue()
        : r.abort(),
    );
    page.setDefaultTimeout(4500);
    const wait = (ms) => page.waitForTimeout(ms);
    const find = (t) => page.getByText(t, { exact: true }).last();
    const click = async (t) => {
      await find(t).click();
      await wait(450);
    };
    const snap = async (n) => {
      if (!/^[a-zA-Z0-9_-]+$/.test(n)) throw new Error("Use a simple screen name");
      await wait(350);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(__dirname, "public/screens", n + ".png"),
      });
    };
    const show = async () =>
      console.log((await page.locator("body").innerText()).slice(-1900));
    await page.goto(base + "/welcome");
    await find("Skip for now").waitFor();
    await wait(1800);
    await show();
    const action = async (line) => {
      const [op, ...parts] = line.trim().split(" ");
      const arg = parts.join(" ");
      if (op === "shot") await snap(arg);
      if (op === "tap") await click(arg);
      if (op === "name")
        await page.getByPlaceholder("Enter your session name").fill(arg);
      if (op === "num") await page.getByLabel("Numerical answer").fill(arg);
      if (op === "radio") await page.getByRole("radio").first().click();
      if (op === "back") await page.goBack();
      if (op === "wait") await wait(+arg);
      if (op === "scroll") {
        await page.mouse.move(190, 470);
        await page.mouse.wheel(0, +arg);
        await wait(350);
      }
      if (op === "button")
        await page
          .getByRole("button", { name: arg, exact: true })
          .last()
          .click();
      if (op === "point") {
        const [x, y] = parts.map(Number);
        await page.mouse.click(x, y);
      }
      await wait(180);
    };
    for await (const line of require("node:readline").createInterface({
      input: process.stdin,
    })) {
      if (line.trim() === "quit") break;
      try {
        for (const step of line.split("|")) await action(step);
      } catch (e) {
        console.log(e.message.slice(0, 450));
      }
      await show();
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  server.close();
  process.exitCode = 1;
});
