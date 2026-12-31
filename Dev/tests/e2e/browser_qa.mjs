// @module: easyreadstudio.tests.e2e.browser_qa
// @purpose: Live Chrome browser E2E verification against built EasyReadStudio v1.0.1 PWA bundle on 127.0.0.1.
// @depends-on: playwright-core, node:http, node:fs, node:path
// @exports: none

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEV_ROOT = path.resolve(HERE, "../..");
const DIST_DIR = path.join(DEV_ROOT, "dist");
const ARTIFACT_DIR = path.join(DEV_ROOT, "docs", "tests");

const MIME_MAP = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml"
};

const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

function findChromePath() {
  const candidates = [
    process.env["CHROME_PATH"],
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome"
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error("No Chromium/Chrome executable found for Stage 2 browser QA.");
}

function startStaticServer(rootDir) {
  const server = http.createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0] || "/";
    const relPath = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
    const target = path.resolve(rootDir, relPath);
    if (!target.startsWith(path.resolve(rootDir)) || !fs.existsSync(target)) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    const ext = path.extname(target);
    res.writeHead(200, { "Content-Type": MIME_MAP[ext] || "application/octet-stream" });
    fs.createReadStream(target).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function main() {
  if (!fs.existsSync(path.join(DIST_DIR, "index.html"))) {
    throw new Error("Missing Dev/dist/index.html — run vite build before E2E QA.");
  }
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

  const { server, port } = await startStaticServer(DIST_DIR);
  const browser = await chromium.launch({
    executablePath: findChromePath(),
    headless: false,
    args: ["--no-first-run", "--disable-gpu"]
  });

  const consoleErrors = [];
  const pageErrors = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 860 },
      acceptDownloads: true
    });
    const page = await context.newPage();
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(String(err)));

    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" });
    await page.waitForSelector("h1");
    if ((await page.textContent("h1")) !== "EasyReadStudio") {
      throw new Error("Unexpected EasyReadStudio H1.");
    }

    const pwaStatus = await page.evaluate(async () => {
      const manRes = await fetch("./manifest.webmanifest");
      const swRes = await fetch("./sw.js");
      return { manifestOk: manRes.ok, swOk: swRes.ok };
    });
    if (!pwaStatus.manifestOk || !pwaStatus.swOk) {
      throw new Error(`PWA assets missing: ${JSON.stringify(pwaStatus)}`);
    }

    await page.selectOption("#select-template", "tenant-rights");
    await page.click("#btn-load-template");
    const tenantTitle = await page.inputValue("#doc-title");
    if (!tenantTitle.includes("Repairs")) {
      throw new Error(`Expected tenant-rights template title, got ${tenantTitle}`);
    }

    await page.check("#opt-legibility");
    await page.check("#opt-margins");
    await page.check("#opt-bilingual");
    await page.waitForSelector('[data-action="sec-heading"]');

    const secHeading = page.locator('[data-action="sec-heading"]').first();
    await secHeading.fill("1. Anote el problema");
    const secBody = page.locator('[data-action="sec-body"]').first();
    await secBody.fill("Tome una foto clara.");
    await secBody.blur();

    const uploadInput = page.locator('[data-action="upload-pic"]').first();
    await uploadInput.setInputFiles({
      name: "clinic-badge.png",
      mimeType: "image/png",
      buffer: Buffer.from(TINY_PNG_BASE64, "base64")
    });
    await page.waitForSelector(".pic-frame img");

    await page.click("#btn-add-block");
    const cards = await page.locator(".block-card").count();
    if (cards !== 4) {
      throw new Error(`Expected 4 blocks after add, got ${cards}`);
    }

    const lastBody = page.locator('[data-action="body"]').last();
    await lastBody.fill(
      "Please utilize the side entrance and subsequently obtain a form from the desk before your appointment begins today."
    );
    await page.waitForTimeout(420);
    await lastBody.blur();

    const warningsText = await page.textContent("#metric-warnings");
    if (Number(warningsText) < 1) {
      throw new Error(`Expected linter warning >= 1, got ${warningsText}`);
    }
    const statusText = (await page.textContent("#status-banner")) || "";
    if (!statusText.includes("Readability")) {
      throw new Error(`Expected debounced status announcement, got: ${statusText}`);
    }

    await page.click("#btn-suggest-glossary");
    const glossaryCount = await page.locator(".glossary-row").count();
    if (glossaryCount < 4) {
      throw new Error(`Expected >= 4 glossary rows after suggestion, got ${glossaryCount}`);
    }
    const glossaryStatus = (await page.textContent("#status-banner")) || "";
    if (!glossaryStatus.includes("suggested glossary")) {
      throw new Error(`Expected glossary suggestion announcement, got: ${glossaryStatus}`);
    }

    const wcagItems = await page.locator("#wcag-panel .wcag-item").count();
    if (wcagItems !== 8) {
      throw new Error(`Expected 8 WCAG 2.2 AA checklist items, got ${wcagItems}`);
    }

    const [htmlDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.click("#btn-export-html")
    ]);
    const htmlPath = path.join(ARTIFACT_DIR, "exported_guide.html");
    await htmlDownload.saveAs(htmlPath);
    const htmlContent = fs.readFileSync(htmlPath, "utf8");
    if (
      !htmlContent.includes('<html lang="en">') ||
      !htmlContent.includes('class="er-copy er-copy-secondary" lang="es"') ||
      !htmlContent.includes("CommonsCraft Open Pictograms (MIT)") ||
      htmlContent.includes("(MIT) (MIT)") ||
      !htmlContent.includes("autonomously by Miles") ||
      !htmlContent.includes("Atkinson Hyperlegible") ||
      !htmlContent.includes("er-bilingual") ||
      !htmlContent.includes("Hard Words Explained (Glossary)") ||
      !htmlContent.includes("1. Anote el problema") ||
      !htmlContent.includes("Tome una foto clara.")
    ) {
      throw new Error(
        "Exported HTML missing BCP-47 lang tags, clean attribution, AI disclosure, legibility CSS, glossary, or bilingual columns."
      );
    }

    const layoutWidths = await page.evaluate(() => {
      const sub = document.getElementById("doc-subtitle")?.getBoundingClientRect().width || 0;
      const tpl = document.getElementById("select-template")?.getBoundingClientRect().width || 0;
      const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
      return { sub, tpl, overflow };
    });
    if (layoutWidths.sub < 400 || layoutWidths.tpl < 400 || layoutWidths.overflow) {
      throw new Error(
        `Desktop 1280px metadata layout check failed: ${JSON.stringify(layoutWidths)}`
      );
    }

    const [pdfDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.click("#btn-export-pdf")
    ]);
    const pdfPath = path.join(ARTIFACT_DIR, "exported_guide.pdf");
    await pdfDownload.saveAs(pdfPath);
    const pdfLatin = fs.readFileSync(pdfPath).toString("latin1");
    if (!pdfLatin.startsWith("%PDF-") || !pdfLatin.includes("/Subtype /Image")) {
      throw new Error("Exported PDF missing %PDF header or embedded PNG image XObject.");
    }

    const shotPath = path.join(ARTIFACT_DIR, "easyread_qa.png");
    await page.screenshot({ path: shotPath, fullPage: false });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    if (mobileOverflow) {
      throw new Error("Horizontal overflow detected at 390x844 mobile viewport.");
    }

    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(
        `Browser errors: console=${consoleErrors.join("; ")} page=${pageErrors.join("; ")}`
      );
    }
    console.log(
      JSON.stringify({ ok: true, cards, warnings: Number(warningsText), pwaStatus, shotPath })
    );
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
