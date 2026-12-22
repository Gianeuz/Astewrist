// Deterministic 4x (1560x3376) cover-to-cover capture suite for the Astewrist commercial.
// Runs entirely offline against apps/mobile/dist with a mock Web Bluetooth wristband.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const commercialDir = path.resolve(__dirname, "..");
const root = path.resolve(commercialDir, "../apps/mobile/dist");
const outDir = path.join(commercialDir, "public/screens");
const base = "http://127.0.0.1:17962";

fs.mkdirSync(outDir, { recursive: true });

// Keep real Date constructor intact; advance Date.now cleanly via offset when needed.
async function mockEnvironment() {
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
    id: "demo-band-01",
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
          throw Error("Unexpected characteristic " + id);
        },
      }),
    },
  });
  Object.defineProperty(navigator, "bluetooth", {
    value: { requestDevice: async () => device },
    configurable: true,
  });
}

async function createPage(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 4,
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.abort();
    const rel = decodeURIComponent(url.pathname);
    const file = path.resolve(root, "." + rel);
    if (!file.startsWith(root + path.sep) && file !== root) return route.abort();
    const target =
      fs.existsSync(file) && fs.statSync(file).isFile()
        ? file
        : path.join(root, "index.html");
    return route.fulfill({ path: target });
  });
  await page.addInitScript(mockEnvironment);
  page.setDefaultTimeout(20000);
  return { context, page };
}

// Find the first visible element matching text that is NOT inside an [inert] container.
async function findActive(page, text, { exact = true, timeout = 15000 } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const loc = page.getByText(text, { exact });
    const count = await loc.count();
    for (let i = 0; i < count; i++) {
      const el = loc.nth(i);
      const ok = await el
        .evaluate((node) => {
          if (!node || !node.isConnected) return false;
          if (node.closest("[inert]")) return false;
          const r = node.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return false;
          const st = getComputedStyle(node);
          return st.visibility !== "hidden" && st.opacity !== "0";
        })
        .catch(() => false);
      if (ok) return el;
    }
    await page.waitForTimeout(150);
  }
  throw new Error(`Timed out waiting for active non-inert text: ${String(text)}`);
}

async function findActiveInput(page, { timeout = 15000 } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const loc = page.locator("input, textarea");
    const count = await loc.count();
    for (let i = 0; i < count; i++) {
      const el = loc.nth(i);
      const ok = await el
        .evaluate((node) => {
          if (!node || !node.isConnected) return false;
          if (node.closest("[inert]")) return false;
          const r = node.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return false;
          const st = getComputedStyle(node);
          return st.visibility !== "hidden" && st.opacity !== "0";
        })
        .catch(() => false);
      if (ok) return el;
    }
    await page.waitForTimeout(150);
  }
  throw new Error("Timed out waiting for active non-inert input");
}

async function clickTab(page, tabText) {
  const tab = page.locator('[role="tab"]').filter({ hasText: tabText }).first();
  await tab.waitFor({ state: "visible" });
  await tab.click();
  await page.waitForTimeout(650);
}

async function clickActive(page, text, opts = {}) {
  const el = await findActive(page, text, opts);
  await el.scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(150);
  await el.click();
  await page.waitForTimeout(500);
  return el;
}

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  });
  const coords = {};
  const snap = async (page, name) => {
    await page.waitForTimeout(550);
    await page.evaluate(() => document.fonts.ready);
    const dest = path.join(outDir, name + ".png");
    await page.screenshot({ path: dest });
    console.log("CAPTURED:", name);
  };
  const recordBox = async (key, locator) => {
    const box = await locator.boundingBox().catch(() => null);
    if (box) {
      coords[key] = {
        x: Math.round(box.x + box.width / 2),
        y: Math.round(box.y + box.height / 2),
      };
      console.log("COORD:", key, coords[key]);
    }
  };

  const onlyArg = process.argv.find((a) => a.startsWith("--only="));
  const onlyTokens = onlyArg
    ? new Set(
        onlyArg
          .slice(7)
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
      )
    : null;
  const shouldRun = (n) => !onlyTokens || onlyTokens.has(String(n));
  const runBandOnly = Boolean(
    onlyTokens && onlyTokens.has("band") && !onlyTokens.has("1"),
  );
  const writeCoords = process.argv.includes("--coords");

  try {
    // =========================================================================
    // FLOW 1: Welcome -> Home -> Settings -> Laptop CLI -> Alerts -> Earbuds -> Web Bluetooth Band & Power Nap
    // Pass --only=band to capture only the 5 BLE wearable & Power Nap screens quickly.
    // =========================================================================
    if (shouldRun(1) || runBandOnly) {
      const { context, page } = await createPage(browser);
      await page.goto(base + "/welcome");
      const skipBtn = await findActive(page, "Skip for now");
      await page.waitForTimeout(800);
      if (!runBandOnly) {
        await recordBox("welcome_skip", skipBtn);
        await snap(page, "welcome");
      }

      // Home Dashboard (Navy Dark)
      await skipBtn.click();
      await findActive(page, "Daily Insight & Tasks");
      await page.waitForTimeout(600);
      if (!runBandOnly) {
        await snap(page, "home");
      }

      // Settings tab -> Dark
      await clickTab(page, "Settings");
      await findActive(page, "Alert Output & Wristband");
      if (!runBandOnly) {
        await snap(page, "settings-dark");

        // Connect Laptop CLI (/laptop-cli) -> expand pairing steps!
        await clickActive(page, "Connect Laptop CLI");
        await page.waitForTimeout(550);
        await clickActive(page, "How to pair your laptop", { exact: false });
        await page.waitForTimeout(600);
        await snap(page, "cli");
        await page.goBack();
        await page.waitForTimeout(600);
      }

      // Alert Output & Wristband hub
      await clickActive(page, "Alert Output & Wristband");
      await findActive(page, "Earbuds Chime");
      if (!runBandOnly) {
        await snap(page, "alerts");

        // Select Phone + Earbuds to show Soft Chime / Clear Ping / Deep Pulse tone picker
        const phoneEarbuds = await findActive(page, "Phone + Earbuds");
        await recordBox("alerts_phone_earbuds", phoneEarbuds);
        await phoneEarbuds.click();
        await page.waitForTimeout(500);
        await page.mouse.move(195, 500);
        await page.mouse.wheel(0, 360);
        await page.waitForTimeout(500);
        await snap(page, "output");

        // Scroll back up -> select BLE Wristband -> Pair Bluetooth band
        await page.mouse.wheel(0, -450);
        await page.waitForTimeout(450);
      }
      await clickActive(page, "BLE Wristband");
      await page.mouse.move(195, 500);
      await page.mouse.wheel(0, 340);
      await page.waitForTimeout(450);
      const pairBtn = await findActive(page, "Pair Bluetooth band");
      await pairBtn.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await recordBox("band_pair_btn", pairBtn);
      await snap(page, "band-pair");

      // Pair mock Web Bluetooth wearable -> connected state!
      await pairBtn.click();
      await findActive(page, "Astewrist Demo Band");
      await page.waitForTimeout(550);
      await snap(page, "band-linked");

      // Back to Settings -> Session tab -> Overnight (Power nap!)
      await page.goBack();
      await page.waitForTimeout(550);
      await clickTab(page, "Session");
      await clickActive(page, "Overnight");
      await page.waitForTimeout(500);
      if (!runBandOnly) {
        await snap(page, "modes-overnight");
      }

      // Fill session name & start Power nap
      const nameInput = await findActiveInput(page);
      await nameInput.scrollIntoViewIfNeeded().catch(() => {});
      await nameInput.fill("25-min Power Nap");
      await page.waitForTimeout(250);
      const startBtn = await findActive(page, "Start Session");
      await startBtn.scrollIntoViewIfNeeded();
      await startBtn.click();
      await page.waitForTimeout(900);
      await snap(page, "band-nap");

      // Advance clock by 25 min + 2 sec -> real wake-time wrist vibration fires!
      await page.evaluate(() => {
        window.__timeOffsetMs += 25 * 60_000 + 2000;
      });
      await page.waitForFunction(
        () => window.motorFrames.some((f) => f[1] > 0),
        { timeout: 15000 },
      );
      await page.waitForTimeout(600);
      await snap(page, "band-wake");

      // Simulate physical wristband tap -> stops vibration motor (frame[1] === 0)!
      await page.evaluate(() => window.tapBand());
      await page.waitForFunction(
        () => window.motorFrames.length > 0 && window.motorFrames.at(-1)[1] === 0,
        { timeout: 10000 },
      );
      await page.waitForTimeout(700);
      await snap(page, "band-awake");

      const frames = await page.evaluate(() => window.motorFrames);
      assert(frames.length >= 2, "Expected wake + stop motor frames");
      assert(frames.every((f) => f.length === 4), "Expected 4-byte GATT frames");
      console.log("VERIFIED GATT MOTOR FRAMES:", frames);

      await context.close();
    }

    // =========================================================================
    // FLOW 2: All 4 Session Modes -> Deep Work Active -> Reviewer Subjects -> "Big O" Search -> Flashcard -> Lesson -> PDF
    // =========================================================================
    if (shouldRun(2)) {
      const { context, page } = await createPage(browser);
      await page.goto(base + "/welcome");
      await clickActive(page, "Skip for now");
      await clickTab(page, "Session");
      await findActive(page, "Deep Work");
      await snap(page, "modes-deep");

      const examCard = await findActive(page, "Quiz/Exam");
      await recordBox("mode_exam", examCard);
      await examCard.click();
      await page.waitForTimeout(500);
      await snap(page, "modes-exam");

      const buildCard = await findActive(page, "Build");
      await recordBox("mode_build", buildCard);
      await buildCard.click();
      await page.waitForTimeout(500);
      await snap(page, "modes-build");

      // Back to Deep Work -> 50m -> "Algorithms review" -> Start Session
      await clickActive(page, "Deep Work");
      try {
        await clickActive(page, "50m", { timeout: 3000 });
      } catch {}
      const nameInput = await findActiveInput(page);
      await nameInput.scrollIntoViewIfNeeded().catch(() => {});
      await nameInput.fill("Algorithms review");
      await clickActive(page, "Start Session");
      await page.waitForTimeout(800);
      await snap(page, "focus");

      // Open Reviewer while Deep Work timer stays running!
      const openRev = await findActive(page, "Open Reviewer");
      await recordBox("focus_open_reviewer", openRev);
      await openRev.click();
      await findActive(page, "Subjects");
      await page.waitForTimeout(600);
      await snap(page, "reviewer-subjects");

      // Instant full-text concept search: "Big O" -> COSC 90 · Lesson 2 · Time complexity
      const searchBox = await findActiveInput(page);
      await recordBox("reviewer_search", searchBox);
      await searchBox.fill("Big O");
      await page.waitForTimeout(650);
      await snap(page, "reviewer-search");

      // Direct Practice CTA -> Practice quiz question -> click "Exponential" to reveal green feedback!
      const practiceBtn = await findActive(page, "Practice");
      await recordBox("search_practice", practiceBtn);
      await practiceBtn.click();
      await page.waitForTimeout(750);
      await snap(page, "question");

      // Pick the correct answer ("Exponential") to reveal instant explanation & feedback
      const expChoice = await findActive(page, "Exponential", { exact: false });
      await recordBox("quiz_exponential", expChoice);
      await expChoice.click();
      await page.waitForTimeout(650);
      await snap(page, "answer");

      // Return cleanly to Reviewer Subjects -> open COSC 90 -> Time complexity -> Lesson Activities & Private PDFs
      await page.goBack();
      await page.waitForTimeout(550);
      // Clear search input using the X button (or empty it)
      const clearBtn = page.getByLabel("Clear search").first();
      if (await clearBtn.isVisible().catch(() => false)) {
        await clearBtn.click();
        await page.waitForTimeout(450);
      }
      // Click the COSC 90 subject card in the list (avoid any header text)
      await clickActive(page, "Design and Analysis of Algorithms", { exact: false });
      await page.waitForTimeout(650);
      await clickActive(page, "Time complexity", { exact: false });
      await page.waitForTimeout(650);
      await snap(page, "lesson");

      // Scroll down to elevated Lecture PDFs card (verified CvSU account & admin approval)
      await page.mouse.move(195, 500);
      await page.mouse.wheel(0, 620);
      await page.waitForTimeout(550);
      await snap(page, "pdf");

      await context.close();
    }

    // =========================================================================
    // FLOW 3: Practice & Tools -> Lesson Games -> Boss Battle -> Custom Exam Builder -> Visual Chart -> Graded Answer
    // =========================================================================
    if (shouldRun(3)) {
      const { context, page } = await createPage(browser);
      await page.goto(base + "/welcome");
      await clickActive(page, "Skip for now");
      await clickTab(page, "Reviewer");

      const toolsSeg = await findActive(page, "Practice & Tools");
      await recordBox("reviewer_tools_seg", toolsSeg);
      await toolsSeg.click();
      await page.waitForTimeout(600);
      await snap(page, "practice-tools");

      // Open Lesson Games -> Pick COSC 90 -> Games hub (Boss Battle + Lesson Quest + 6 puzzles)
      const gamesBtn = await findActive(page, "Lesson Games", { exact: false });
      await recordBox("tools_games", gamesBtn);
      await gamesBtn.click();
      await page.waitForTimeout(650);
      await clickActive(page, "COSC 90", { exact: false });
      await page.waitForTimeout(700);
      await snap(page, "games-hub");

      // Launch Boss Battle!
      const bossBtn = await findActive(page, "Boss Battle", { exact: true });
      await recordBox("games_boss", bossBtn);
      await bossBtn.click();
      await page.waitForTimeout(850);
      await snap(page, "boss-battle");

      // Navigate back in-app to Practice & Tools -> Custom Exam Builder (preserves guest session!)
      await page.goBack();
      await page.waitForTimeout(450);
      await page.goBack();
      await page.waitForTimeout(450);
      await page.goBack();
      await page.waitForTimeout(550);
      const buildExamBtn = await findActive(page, "Build an exam", { exact: false });
      await recordBox("tools_exam_builder", buildExamBtn);
      await buildExamBtn.click();
      await page.waitForTimeout(850);
      await snap(page, "builder");

      // Visual challenge (Bar Chart / Weighted Graph) -> Exam Preview -> Start Exam!
      const visualBtn = await findActive(page, "Try visual problems");
      await visualBtn.scrollIntoViewIfNeeded();
      await recordBox("builder_visual", visualBtn);
      await visualBtn.click();
      await page.waitForTimeout(750);
      await snap(page, "preview");

      const startExamBtn = await findActive(page, "Start exam");
      await startExamBtn.scrollIntoViewIfNeeded();
      await recordBox("preview_start_exam", startExamBtn);
      await startExamBtn.click();
      await page.waitForTimeout(850);
      await snap(page, "graph");

      // Compute exact answer for whichever visual chart/graph is currently shown and check!
      const numField = await findActiveInput(page, { timeout: 8000 }).catch(() => null);
      if (numField) {
        const computed = await page.evaluate(() => {
          const text = document.body.innerText;
          const svgTexts = [...document.querySelectorAll("svg text")].map((el) =>
            (el.textContent || "").trim(),
          );
          const nums = svgTexts
            .map((s) => Number(s))
            .filter((n) => Number.isFinite(n) && n > 0 && n < 100);
          if (/mean/i.test(text) && nums.length >= 5) {
            const vals = nums.slice(0, 5);
            return String(Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100);
          }
          if (/median/i.test(text) && nums.length >= 5) {
            const vals = [...nums.slice(0, 5)].sort((a, b) => a - b);
            return String(vals[2]);
          }
          if (/range/i.test(text) && nums.length >= 5) {
            const vals = nums.slice(0, 5);
            return String(Math.max(...vals) - Math.min(...vals));
          }
          if (/total|sum/i.test(text) && nums.length >= 5) {
            const vals = nums.slice(0, 5);
            return String(vals.reduce((a, b) => a + b, 0));
          }
          if (/shortest/i.test(text) && nums.length >= 4) {
            const [ab, bd, ac, cd] = nums;
            return String(Math.min(ab + bd, ac + cd));
          }
          if (/spanning|minimum/i.test(text) && nums.length >= 4) {
            const vals = [...nums.slice(0, 4)].sort((a, b) => a - b);
            return String(vals[0] + vals[1] + vals[2]);
          }
          return nums.length ? String(nums[0]) : "12";
        });
        console.log("COMPUTED VISUAL ANSWER:", computed);
        await numField.fill(computed);
        const checkBtn = await findActive(page, "Check answer", { exact: false, timeout: 4000 }).catch(() => null);
        if (checkBtn) {
          await checkBtn.click();
          await page.waitForTimeout(700);
        }
      }
      await snap(page, "correct");

      await context.close();
    }

    // =========================================================================
    // FLOW 4: Daily Insight & Tasks -> Study Plan -> Study Progress -> Demo Build Finishing -> Activity Log -> FIL & Light Mode
    // =========================================================================
    if (shouldRun(4)) {
      const { context, page } = await createPage(browser);
      await page.goto(base + "/welcome");
      await clickActive(page, "Skip for now");

      // Daily Insight & Tasks (/learning?page=brief)
      await clickActive(page, "Daily Insight & Tasks");
      await page.waitForTimeout(750);
      await snap(page, "brief");
      await page.goBack();
      await page.waitForTimeout(550);

      // Open Study Workspace -> Study Plan & Progress (in-app navigation!)
      await clickTab(page, "Reviewer");
      await clickActive(page, "Practice & Tools");
      await page.waitForTimeout(450);
      await clickActive(page, "Study Workspace", { exact: false });
      await page.waitForTimeout(650);
      await clickActive(page, "Study plan", { exact: false });
      await page.waitForTimeout(650);
      await snap(page, "plan");
      await page.goBack();
      await page.waitForTimeout(500);
      await clickActive(page, "Your progress", { exact: false });
      await page.waitForTimeout(650);
      await snap(page, "progress");
      await page.goBack();
      await page.waitForTimeout(450);
      await page.goBack();
      await page.waitForTimeout(450);

      // Open Demo Mode in Settings -> Trigger Build Finishing (94%) & Completed (0)
      await clickTab(page, "Settings");
      await page.waitForTimeout(550);
      await clickActive(page, "Capstone & Developer Tools");
      await page.waitForTimeout(450);
      await clickActive(page, "Open Demo Mode");
      await page.waitForTimeout(550);
      await clickActive(page, "Job Finishing (94%)");
      await page.waitForTimeout(750);
      await snap(page, "build-alert");

      // Confirm/dismiss the finishing alert banner, then navigate back to Settings!
      try {
        await clickActive(page, "Confirm", { timeout: 3000 });
        await page.waitForTimeout(350);
      } catch {}
      await page.goBack();
      await page.waitForTimeout(550);

      // Trigger Job Completed (0) -> confirm -> back -> Activity Log
      await clickActive(page, "Open Demo Mode");
      await page.waitForTimeout(500);
      await clickActive(page, "Job Completed (0)");
      await page.waitForTimeout(750);
      try {
        await clickActive(page, "Confirm", { timeout: 2500 });
        await page.waitForTimeout(350);
      } catch {}
      await page.goBack();
      await page.waitForTimeout(550);

      // Activity Log tab (date-grouped Today + filter chips)
      await clickTab(page, "Activity");
      await page.waitForTimeout(650);
      await snap(page, "activity-log");

      // Switch to FIL + Light Mode in Settings
      await clickTab(page, "Settings");
      await page.waitForTimeout(600);
      // Scroll back to top of Settings to show Preferences + language + theme cleanly
      await page.mouse.move(195, 450);
      await page.mouse.wheel(0, -1200);
      await page.waitForTimeout(400);
      await clickActive(page, "FIL");
      await page.waitForTimeout(450);
      const themeClicked = await page.evaluate(() => {
        const switches = [...document.querySelectorAll('[role="switch"], input[type="checkbox"]')].filter(
          (n) => !n.closest("[inert]") && n.getBoundingClientRect().width > 0,
        );
        if (switches.length > 0) {
          switches[0].click();
          return true;
        }
        const btns = [...document.querySelectorAll('[role="button"]')].filter(
          (n) =>
            !n.closest("[inert]") &&
            /light|dark|theme|tema|maliwanag/i.test(n.getAttribute("aria-label") || ""),
        );
        if (btns.length > 0) {
          btns[0].click();
          return true;
        }
        return false;
      });
      console.log("THEME TOGGLED:", themeClicked);
      await page.waitForTimeout(650);
      await snap(page, "settings-fil-light");

      // Switch back to EN while keeping Light Mode -> Home Light!
      await clickActive(page, "EN");
      await page.waitForTimeout(450);
      await clickTab(page, "Home");
      await page.waitForTimeout(650);
      await snap(page, "home-light");

      await context.close();
    }

    if (writeCoords) {
      fs.mkdirSync(path.join(commercialDir, "out"), { recursive: true });
      fs.writeFileSync(
        path.join(commercialDir, "out/coords.json"),
        JSON.stringify(coords, null, 2) + "\n",
      );
    }
    console.log("ALL CAPTURES COMPLETE.");
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error("CAPTURE FAILED:", err);
  process.exitCode = 1;
});
