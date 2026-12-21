// Local product demo, always disconnected from real Bluetooth devices and networks.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const root = path.resolve(__dirname, "../apps/mobile/dist");
const base = "http://127.0.0.1:17961";

async function mockBand() {
  const realDateNow = Date.now.bind(Date);
  window.__timeOffsetMs = 0;
  Date.now = () => realDateNow() + window.__timeOffsetMs;

  const tap = Object.assign(new EventTarget(), {
    value: new DataView(Uint8Array.of(1).buffer),
    startNotifications: async () => {},
  });
  const battery = Object.assign(new EventTarget(), {
    properties: { notify: false },
    readValue: async () => new DataView(Uint8Array.of(85).buffer),
  });
  window.motorFrames = [];
  window.tapBand = () =>
    tap.dispatchEvent(new Event("characteristicvaluechanged"));
  const motor = {
    properties: { write: true },
    writeValueWithResponse: async (bytes) =>
      window.motorFrames.push([...bytes]),
  };
  const device = Object.assign(new EventTarget(), {
    id: "demo",
    name: "Astewrist Demo Band",
    gatt: {
      connect: async () => {},
      connected: true,
      disconnect: () =>
        device.dispatchEvent(new Event("gattserverdisconnected")),
      getPrimaryService: async () => ({
        getCharacteristic: async (id) => {
          if (id.startsWith("6e400002")) return motor;
          if (id.startsWith("6e400003")) return tap;
          if (id.startsWith("00002a19")) return battery;
          throw Error("Unexpected characteristic");
        },
      }),
    },
  });
  Object.defineProperty(navigator, "bluetooth", {
    value: { requestDevice: async () => device },
    configurable: true,
  });
}

async function capture() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 4,
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      const file = path.resolve(root, "." + decodeURIComponent(url.pathname));
      if (!file.startsWith(root + path.sep)) return route.abort();
      return route.fulfill({
        path:
          fs.existsSync(file) && fs.statSync(file).isFile()
            ? file
            : path.join(root, "index.html"),
      });
    });
    await page.addInitScript(mockBand);
    page.setDefaultTimeout(22000);
    const find = (text) =>
      page.getByText(text, { exact: true }).filter({ visible: true }).first();
    const snap = async (name) => {
      await page.waitForTimeout(600);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(__dirname, "public/screens", name + ".png"),
      });
    };
    await page.goto(base + "/welcome");
    await find("Skip for now").click();
    await page.locator('[role="tab"]').filter({ hasText: "Settings" }).first().click();
    await page.waitForTimeout(850);
    await find("Alert Output & Wristband").click();
    await page.mouse.move(195, 500);
    await page.mouse.wheel(0, 320);
    const pair = find("Pair Bluetooth band");
    await page.waitForTimeout(800);
    await pair.waitFor();
    await snap("band-pair");
    console.log("Pair button", await pair.boundingBox());
    await pair.click();
    await find("Astewrist Demo Band").waitFor();
    await snap("band-linked");
    await page.goBack();
    await page.waitForTimeout(700);
    await page.locator('[role="tab"]').filter({ hasText: "Session" }).first().click();
    await page.waitForTimeout(650);
    await find("Overnight").click();
    const nameInput = page.getByPlaceholder(/session name|exam|nap/i).first();
    if (await nameInput.isVisible().catch(() => false)) {
      await nameInput.fill("25-min Power Nap");
    }
    const startBtn = page.getByRole("button", { name: /Start/i }).last();
    await startBtn.scrollIntoViewIfNeeded();
    await startBtn.click();
    await page.waitForTimeout(800);
    await snap("band-nap");
    // Advance past the 25-minute Power nap wake time (zero pre-wake alerts, wake escalation at 25:00).
    await page.evaluate(() => {
      window.__timeOffsetMs += 25 * 60_000 + 2000;
    });
    await page.waitForFunction(() =>
      window.motorFrames.some((frame) => frame[1] > 0),
    );
    await snap("band-wake");
    await page.evaluate(() => window.tapBand());
    await page.waitForFunction(() => window.motorFrames.at(-1)[1] === 0);
    await page.waitForTimeout(600);
    await snap("band-awake");
    const frames = await page.evaluate(() => window.motorFrames);
    assert(frames.every((frame) => frame.length === 4));
    console.log("Wake and stop", frames);
  } finally {
    await browser.close();
  }
}
capture().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
