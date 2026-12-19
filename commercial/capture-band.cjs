// Local product demo, always disconnected from real Bluetooth devices and networks.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const root = path.resolve(__dirname, "../apps/mobile/dist");
const base = "http://127.0.0.1:17961";

async function mockBand() {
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
    await find("Settings").click();
    await page.waitForTimeout(850);
    await find("Alert Output & Wristband").click();
    const pair = find("Pair Bluetooth band");
    await page.waitForTimeout(1200);
    await pair.waitFor();
    await snap("band-pair");
    console.log("Pair button", await pair.boundingBox());
    await pair.click();
    await find("Astewrist Demo Band").waitFor();
    await snap("band-linked");
    await page.goBack();
    await page.waitForTimeout(700);
    await find("Home").click();
    await page.waitForTimeout(650);
    await find("Overnight").click();
    await find("Escalating wake-up active").waitFor();
    await snap("band-nap");
    // Skip the first 20 minutes of the preset to exercise the real timer logic.
    await page.evaluate(() => {
      const now = Date.now;
      Date.now = () => now() + 20 * 60000;
    });
    await page.waitForFunction(() =>
      window.motorFrames.some((frame) => frame[1] > 0),
    );
    await snap("band-wake");
    await page.evaluate(() => window.tapBand());
    await page.waitForFunction(() => window.motorFrames.at(-1)[1] === 0);
    await find("Tap Band").waitFor({ state: "hidden" });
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
