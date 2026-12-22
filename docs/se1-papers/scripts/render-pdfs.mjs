#!/usr/bin/env node
/**
 * render-pdfs.mjs
 *
 * Compiles HTML academic papers into US Letter PDFs via headless Chrome.
 * Automatically performs a deterministic 2-pass TOC page-number sync whenever
 * an HTML document contains `.toc-page[data-target="<id>"]` spans:
 *   Pass 1: Injects zero-layout-impact unique anchor markers into target IDs,
 *           renders a temp PDF, extracts exact rendered page numbers via
 *           `pdftotext`, and updates every `.toc-page` span in the source HTML.
 *   Pass 2: Re-renders the clean updated HTML into the final PDF so TOC page
 *           numbers match the rendered PDF 100%.
 *
 * Usage:
 *   node docs/se1-papers/scripts/render-pdfs.mjs
 *       Compiles all docs/se1-papers/html/*.html -> docs/se1-papers/pdfs/*.pdf
 *
 *   node docs/se1-papers/scripts/render-pdfs.mjs 04-project-plan.html 05-srs.html
 *       Compiles only the specified HTML file(s)
 *
 *   node docs/se1-papers/scripts/render-pdfs.mjs --input /path/in.html --output /path/out.pdf [--no-write-html]
 *       Compiles an explicit HTML file to an explicit PDF path
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SE1_ROOT = path.resolve(__dirname, "..");
const HTML_DIR = path.join(SE1_ROOT, "html");
const PDF_DIR = path.join(SE1_ROOT, "pdfs");

const CHROME_BIN = process.env.CHROME_BIN || "/usr/bin/google-chrome";

function parseArgs(argv) {
  const opts = {
    input: null,
    output: null,
    writeHtml: true,
    files: [],
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--input" && argv[i + 1]) {
      opts.input = path.resolve(argv[++i]);
    } else if (arg === "--output" && argv[i + 1]) {
      opts.output = path.resolve(argv[++i]);
    } else if (arg === "--no-write-html") {
      opts.writeHtml = false;
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: node render-pdfs.mjs [file1.html ...] [--input a.html --output b.pdf] [--no-write-html]"
      );
      process.exit(0);
    } else if (!arg.startsWith("--")) {
      opts.files.push(arg);
    }
  }
  return opts;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Matches `<span ... class="...toc-page..." ... data-target="ID" ...>TEXT</span>`
 * regardless of attribute order or single/double quotes.
 */
const TOC_SPAN_REGEX =
  /<span\b([^>]*\bclass\s*=\s*["'][^"']*\btoc-page\b[^"']*["'][^>]*\bdata-target\s*=\s*["']([^"']+)["'][^>]*|[^>]*\bdata-target\s*=\s*["']([^"']+)["'][^>]*\bclass\s*=\s*["'][^"']*\btoc-page\b[^"']*["'][^>]*)>([\s\S]*?)<\/span>/gi;

function extractTocTargets(html) {
  const targets = new Set();
  for (const m of html.matchAll(TOC_SPAN_REGEX)) {
    const targetId = m[2] || m[3];
    if (targetId) targets.add(targetId.trim());
  }
  return targets;
}

function extractPageOffset(html) {
  const m = html.match(/<body\b[^>]*\bdata-page-offset\s*=\s*["'](-?\d+)["']/i);
  return m ? Number(m[1]) : 0;
}

function injectBaseHref(html, htmlDir) {
  if (/<base\b/i.test(html)) {
    return html;
  }
  const baseHref = pathToFileURL(htmlDir.endsWith(path.sep) ? htmlDir : htmlDir + path.sep).href;
  if (/<head\b[^>]*>/i.test(html)) {
    return html.replace(/<head\b[^>]*>/i, (match) => `${match}\n  <base href="${baseHref}" />`);
  }
  return `<base href="${baseHref}" />\n${html}`;
}

function injectDiscoveryAnchors(html, targetIds) {
  // Normalize placeholder digits so Pass 1 line widths match Pass 2
  let pass1 = html.replace(TOC_SPAN_REGEX, (full, attrs) => `<span${attrs}>99</span>`);

  const missingInDom = [];

  for (const id of targetIds) {
    const escaped = escapeRegExp(id);
    const marker = `<span class="toc-sync-anchor" style="display:inline-block;width:0;height:0;overflow:visible;font-size:1px;line-height:0;color:rgba(255,255,255,0.01);pointer-events:none;white-space:nowrap;">@@TOC_ANCHOR:${id}@@</span>`;

    // Match opening tag with this id; if container is immediately followed by a heading, attach inside the heading
    const containerWithHeadingRe = new RegExp(
      `(<(?:section|div|article)\\b[^>]*\\bid\\s*=\\s*["']${escaped}["'][^>]*>\\s*<h[1-6]\\b[^>]*>)`,
      "i"
    );
    const directTagRe = new RegExp(
      `(<[a-zA-Z][a-zA-Z0-9-]*\\b[^>]*\\bid\\s*=\\s*["']${escaped}["'][^>]*>)`,
      "i"
    );

    if (containerWithHeadingRe.test(pass1)) {
      pass1 = pass1.replace(containerWithHeadingRe, `$1${marker}`);
    } else if (directTagRe.test(pass1)) {
      pass1 = pass1.replace(directTagRe, `$1${marker}`);
    } else {
      missingInDom.push(id);
    }
  }

  return { pass1Html: pass1, missingInDom };
}

function runChromePrintToPdf(htmlPath, pdfPath, chromeProfileDir) {
  fs.mkdirSync(path.dirname(pdfPath), { recursive: true });
  execFileSync(
    CHROME_BIN,
    [
      "--headless",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      `--user-data-dir=${chromeProfileDir}`,
      "--virtual-time-budget=3000",
      "--no-pdf-header-footer",
      `--print-to-pdf=${pdfPath}`,
      pathToFileURL(htmlPath).href,
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );
}

function extractAnchorPages(pdfPath, pageOffset) {
  const rawText = execFileSync("pdftotext", [pdfPath, "-"], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  const pages = rawText.split("\f");
  const pageMap = new Map();
  const anchorRe = /@@TOC_ANCHOR:([^@]+)@@/g;

  for (let i = 0; i < pages.length; i++) {
    const pageNum = i + 1 - pageOffset;
    for (const m of pages[i].matchAll(anchorRe)) {
      const id = m[1].trim();
      if (!pageMap.has(id)) {
        pageMap.set(id, pageNum);
      }
    }
  }
  return pageMap;
}

function getPdfInfo(pdfPath) {
  const out = execFileSync("pdfinfo", [pdfPath], { encoding: "utf8" });
  const pagesMatch = out.match(/^Pages:\s*(\d+)/m);
  const sizeMatch = out.match(/^Page size:\s*(.+)$/m);
  return {
    pages: pagesMatch ? Number(pagesMatch[1]) : 0,
    pageSize: sizeMatch ? sizeMatch[1].trim() : "unknown",
  };
}

function replaceTocPageNumbers(html, pageMap) {
  let replacedCount = 0;
  const updated = html.replace(TOC_SPAN_REGEX, (full, attrs, idA, idB, oldText) => {
    const id = (idA || idB || "").trim();
    if (pageMap.has(id)) {
      replacedCount++;
      return `<span${attrs}>${pageMap.get(id)}</span>`;
    }
    return full;
  });
  return { updatedHtml: updated, replacedCount };
}

function renderOneHtml(htmlPath, pdfPath, writeHtml, chromeProfileDir) {
  const origHtml = fs.readFileSync(htmlPath, "utf8");
  const targetIds = extractTocTargets(origHtml);

  if (targetIds.size === 0) {
    runChromePrintToPdf(htmlPath, pdfPath, chromeProfileDir);
    const info = getPdfInfo(pdfPath);
    const sizeKb = (fs.statSync(pdfPath).size / 1024).toFixed(1);
    console.log(
      `[OK] ${path.basename(htmlPath)} -> ${path.basename(pdfPath)} (${info.pages} pages, ${info.pageSize}, ${sizeKb} KB, 1-pass)`
    );
    return;
  }

  // 2-Pass TOC Page Number Sync
  const pageOffset = extractPageOffset(origHtml);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "astewrist-pdf-toc-"));

  try {
    const { pass1Html, missingInDom } = injectDiscoveryAnchors(origHtml, targetIds);
    if (missingInDom.length > 0) {
      console.warn(
        `[WARN] ${path.basename(htmlPath)}: TOC data-target IDs not found in HTML DOM: ${missingInDom.join(", ")}`
      );
    }

    const pass1WithBase = injectBaseHref(pass1Html, path.dirname(htmlPath));
    const pass1HtmlPath = path.join(tmpDir, "pass1.html");
    const pass1PdfPath = path.join(tmpDir, "pass1.pdf");
    fs.writeFileSync(pass1HtmlPath, pass1WithBase, "utf8");

    runChromePrintToPdf(pass1HtmlPath, pass1PdfPath, chromeProfileDir);
    const pageMap = extractAnchorPages(pass1PdfPath, pageOffset);

    const unresolved = [...targetIds].filter((id) => !pageMap.has(id));
    if (unresolved.length > 0) {
      console.warn(
        `[WARN] ${path.basename(htmlPath)}: Could not resolve rendered page for: ${unresolved.join(", ")}`
      );
    }

    const { updatedHtml, replacedCount } = replaceTocPageNumbers(origHtml, pageMap);

    let pass2SourcePath = htmlPath;
    if (writeHtml) {
      fs.writeFileSync(htmlPath, updatedHtml, "utf8");
    } else {
      pass2SourcePath = path.join(tmpDir, "pass2.html");
      fs.writeFileSync(pass2SourcePath, injectBaseHref(updatedHtml, path.dirname(htmlPath)), "utf8");
    }

    runChromePrintToPdf(pass2SourcePath, pdfPath, chromeProfileDir);
    const info = getPdfInfo(pdfPath);
    const sizeKb = (fs.statSync(pdfPath).size / 1024).toFixed(1);
    console.log(
      `[OK] ${path.basename(htmlPath)} -> ${path.basename(pdfPath)} (${info.pages} pages, ${info.pageSize}, ${sizeKb} KB, 2-pass TOC synced ${replacedCount}/${targetIds.size})`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function resolveTargets(opts) {
  if (opts.input) {
    const out = opts.output || opts.input.replace(/\.html?$/i, ".pdf");
    return [{ html: opts.input, pdf: out }];
  }

  if (opts.files.length > 0) {
    return opts.files.map((raw) => {
      const candidates = [path.resolve(raw), path.join(HTML_DIR, raw)];
      const found = candidates.find((p) => fs.existsSync(p));
      if (!found) {
        throw new Error(`HTML file not found: ${raw}`);
      }
      const base = path.basename(found).replace(/\.html?$/i, ".pdf");
      return { html: found, pdf: path.join(PDF_DIR, base) };
    });
  }

  if (!fs.existsSync(HTML_DIR)) {
    return [];
  }

  return fs
    .readdirSync(HTML_DIR)
    .filter((f) => f.toLowerCase().endsWith(".html"))
    .sort()
    .map((f) => ({
      html: path.join(HTML_DIR, f),
      pdf: path.join(PDF_DIR, f.replace(/\.html$/i, ".pdf")),
    }));
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const targets = resolveTargets(opts);

  if (targets.length === 0) {
    console.log("No HTML files found to render.");
    return;
  }

  const chromeProfileDir = fs.mkdtempSync(path.join(os.tmpdir(), "astewrist-chrome-pdf-"));
  try {
    for (const { html, pdf } of targets) {
      renderOneHtml(html, pdf, opts.writeHtml, chromeProfileDir);
    }
  } finally {
    fs.rmSync(chromeProfileDir, { recursive: true, force: true });
  }
}

main();
