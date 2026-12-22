#!/usr/bin/env node
/**
 * render-diagrams.mjs
 *
 * Rasterizes vector SVG diagrams (and the CvSU header emblem) into crisp
 * high-DPI PNGs (2x scale / ~300+ DPI at print width) using headless Chrome.
 *
 * Usage:
 *   node docs/se1-papers/scripts/render-diagrams.mjs
 *       Renders all docs/se1-papers/diagrams/*.svg -> *.png
 *       AND docs/se1-papers/assets/cvsu-header-emblem.svg -> *.png
 *
 *   node docs/se1-papers/scripts/render-diagrams.mjs 01-problem-stratification.svg ...
 *       Renders only the specified SVG file(s)
 *
 *   node docs/se1-papers/scripts/render-diagrams.mjs --emblem-only
 *       Renders only assets/cvsu-header-emblem.svg
 *
 *   node docs/se1-papers/scripts/render-diagrams.mjs --input /path/in.svg --output /path/out.png [--scale 2]
 *       Renders an explicit SVG file to an explicit PNG path
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SE1_ROOT = path.resolve(__dirname, "..");
const DIAGRAMS_DIR = path.join(SE1_ROOT, "diagrams");
const ASSETS_DIR = path.join(SE1_ROOT, "assets");
const EMBLEM_SVG = path.join(ASSETS_DIR, "cvsu-header-emblem.svg");

const CHROME_BIN = process.env.CHROME_BIN || "/usr/bin/google-chrome";
const VENV_PYTHON = path.join(os.homedir(), ".local/share/astewrist-docs/bin/python");
const PYTHON_BIN = fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : "python3";

function parseArgs(argv) {
  const opts = {
    scale: 2,
    input: null,
    output: null,
    emblemOnly: false,
    files: [],
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--scale" && argv[i + 1]) {
      opts.scale = Number(argv[++i]);
      if (!Number.isFinite(opts.scale) || opts.scale <= 0) {
        throw new Error(`Invalid --scale value: ${opts.scale}`);
      }
    } else if (arg === "--input" && argv[i + 1]) {
      opts.input = path.resolve(argv[++i]);
    } else if (arg === "--output" && argv[i + 1]) {
      opts.output = path.resolve(argv[++i]);
    } else if (arg === "--emblem-only") {
      opts.emblemOnly = true;
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: node render-diagrams.mjs [file1.svg ...] [--emblem-only] [--scale 2] [--input a.svg --output b.png]"
      );
      process.exit(0);
    } else if (!arg.startsWith("--")) {
      opts.files.push(arg);
    }
  }
  return opts;
}

function parseSvgDimensions(svgText, svgPath) {
  const openTagMatch = svgText.match(/<svg\b[^>]*>/i);
  if (!openTagMatch) {
    throw new Error(`No <svg> root element found in ${svgPath}`);
  }
  const openTag = openTagMatch[0];

  const vbMatch = openTag.match(/viewBox\s*=\s*["']\s*([^"']+)\s*["']/i);
  if (vbMatch) {
    const parts = vbMatch[1]
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite) && parts[2] > 0 && parts[3] > 0) {
      return {
        width: Math.ceil(parts[2]),
        height: Math.ceil(parts[3]),
        hasViewBox: true,
      };
    }
  }

  const wMatch = openTag.match(/\bwidth\s*=\s*["']\s*([0-9.]+)(?:px)?\s*["']/i);
  const hMatch = openTag.match(/\bheight\s*=\s*["']\s*([0-9.]+)(?:px)?\s*["']/i);
  if (wMatch && hMatch) {
    const width = Math.ceil(Number(wMatch[1]));
    const height = Math.ceil(Number(hMatch[1]));
    if (width > 0 && height > 0) {
      return { width, height, hasViewBox: false };
    }
  }

  throw new Error(
    `Cannot determine SVG dimensions (missing viewBox and numeric width/height) in ${svgPath}`
  );
}

function normalizeSvgMarkup(svgText, width, height, hasViewBox) {
  // Strip optional XML prolog/DOCTYPE so SVG embeds cleanly inside HTML5
  let cleaned = svgText
    .replace(/^\uFEFF/, "")
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .trim();

  if (!hasViewBox) {
    cleaned = cleaned.replace(
      /<svg\b/i,
      `<svg viewBox="0 0 ${width} ${height}"`
    );
  }
  return cleaned;
}

function verifyAndFixPng(pngPath, expectedW, expectedH) {
  const pyCode = `
import sys
from PIL import Image

path, exp_w, exp_h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
im = Image.open(path).convert("RGB")
w, h = im.size
cropped = False
if (w, h) != (exp_w, exp_h):
    if w >= exp_w and h >= exp_h:
        im = im.crop((0, 0, exp_w, exp_h))
        im.save(path, format="PNG", optimize=True)
        w, h = im.size
        cropped = True
    else:
        raise RuntimeError(f"Rendered PNG smaller than expected: {w}x{h} < {exp_w}x{exp_h}")

# Verify image is not blank white
extrema = im.getextrema()
is_blank = all(lo == 255 and hi == 255 for lo, hi in extrema)
if is_blank:
    raise RuntimeError("Rendered PNG is completely blank white!")

# Edge clipping heuristic: check 1px perimeter for non-white ink
px = im.load()
edge_ink = 0
for x in range(w):
    if px[x, 0] != (255, 255, 255) or px[x, h - 1] != (255, 255, 255):
        edge_ink += 1
for y in range(h):
    if px[0, y] != (255, 255, 255) or px[w - 1, y] != (255, 255, 255):
        edge_ink += 1

print(f"{w}x{h}|cropped={cropped}|edge_ink={edge_ink}")
`;
  const out = execFileSync(
    PYTHON_BIN,
    ["-c", pyCode, pngPath, String(expectedW), String(expectedH)],
    { encoding: "utf8" }
  ).trim();
  return out;
}

function renderOneSvg(svgPath, pngPath, scale, chromeProfileDir) {
  const svgText = fs.readFileSync(svgPath, "utf8");
  const { width, height, hasViewBox } = parseSvgDimensions(svgText, svgPath);
  const inlineSvg = normalizeSvgMarkup(svgText, width, height, hasViewBox);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "astewrist-svg-"));
  const htmlPath = path.join(tmpDir, "render.html");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      background: #FFFFFF;
    }
    svg {
      display: block;
      width: ${width}px !important;
      height: ${height}px !important;
    }
  </style>
</head>
<body>${inlineSvg}</body>
</html>`;

  fs.writeFileSync(htmlPath, html, "utf8");
  fs.mkdirSync(path.dirname(pngPath), { recursive: true });

  try {
    execFileSync(
      CHROME_BIN,
      [
        "--headless",
        "--disable-gpu",
        "--no-sandbox",
        "--hide-scrollbars",
        "--disable-dev-shm-usage",
        `--user-data-dir=${chromeProfileDir}`,
        `--force-device-scale-factor=${scale}`,
        `--window-size=${width},${height}`,
        "--virtual-time-budget=2000",
        `--screenshot=${pngPath}`,
        pathToFileURL(htmlPath).href,
      ],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const expectedW = Math.round(width * scale);
  const expectedH = Math.round(height * scale);
  const check = verifyAndFixPng(pngPath, expectedW, expectedH);
  const sizeKb = (fs.statSync(pngPath).size / 1024).toFixed(1);
  console.log(
    `[OK] ${path.basename(svgPath)} -> ${path.basename(pngPath)} (${check}, ${sizeKb} KB)`
  );
}

function resolveTargetPairs(opts) {
  if (opts.input) {
    const out = opts.output || opts.input.replace(/\.svg$/i, ".png");
    return [{ svg: opts.input, png: out }];
  }

  if (opts.emblemOnly) {
    if (!fs.existsSync(EMBLEM_SVG)) {
      throw new Error(`Emblem SVG not found: ${EMBLEM_SVG}`);
    }
    return [{ svg: EMBLEM_SVG, png: EMBLEM_SVG.replace(/\.svg$/i, ".png") }];
  }

  if (opts.files.length > 0) {
    return opts.files.map((raw) => {
      const candidates = [
        path.resolve(raw),
        path.join(DIAGRAMS_DIR, raw),
        path.join(ASSETS_DIR, raw),
      ];
      const found = candidates.find((p) => fs.existsSync(p));
      if (!found) {
        throw new Error(`SVG file not found: ${raw}`);
      }
      return { svg: found, png: found.replace(/\.svg$/i, ".png") };
    });
  }

  const pairs = [];
  if (fs.existsSync(EMBLEM_SVG)) {
    pairs.push({ svg: EMBLEM_SVG, png: EMBLEM_SVG.replace(/\.svg$/i, ".png") });
  }
  if (fs.existsSync(DIAGRAMS_DIR)) {
    const svgs = fs
      .readdirSync(DIAGRAMS_DIR)
      .filter((f) => f.toLowerCase().endsWith(".svg"))
      .sort();
    for (const file of svgs) {
      const svg = path.join(DIAGRAMS_DIR, file);
      pairs.push({ svg, png: svg.replace(/\.svg$/i, ".png") });
    }
  }
  return pairs;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const pairs = resolveTargetPairs(opts);

  if (pairs.length === 0) {
    console.log("No SVG files found to render.");
    return;
  }

  const chromeProfileDir = fs.mkdtempSync(path.join(os.tmpdir(), "astewrist-chrome-svg-"));
  try {
    for (const { svg, png } of pairs) {
      renderOneSvg(svg, png, opts.scale, chromeProfileDir);
    }
  } finally {
    fs.rmSync(chromeProfileDir, { recursive: true, force: true });
  }
}

main();
