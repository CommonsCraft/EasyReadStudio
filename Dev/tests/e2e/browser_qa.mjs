// @module: easyreadstudio.tests.e2e.browser_qa
// @purpose: Live Chrome browser E2E verification against built production bundle on 127.0.0.1 ephemeral port.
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
  ".svg": "image/svg+xml"
};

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
    const heading = await page.textContent("h1");
    if (heading !== "EasyReadStudio") {
      throw new Error(`Unexpected H1: ${heading}`);
    }

    await page.click("#btn-add-block");
    const cards = await page.locator(".block-card").count();
    if (cards !== 4) {
      throw new Error(`Expected 4 blocks after add, got ${cards}`);
    }

    const lastBody = page.locator('[data-action="body"]').last();
    await lastBody.fill(
      "Please utilize the side entrance and subsequently obtain a form from the desk before your appointment begins today."
    );
    await lastBody.blur();

    const warningsText = await page.textContent("#metric-warnings");
    if (Number(warningsText) < 1) {
      throw new Error(`Expected linter warning >= 1, got ${warningsText}`);
    }

    const [htmlDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.click("#btn-export-html")
    ]);
    const htmlPath = path.join(ARTIFACT_DIR, "exported_guide.html");
    await htmlDownload.saveAs(htmlPath);
    const htmlContent = fs.readFileSync(htmlPath, "utf8");
    if (!htmlContent.includes("autonomously by Miles") || !htmlContent.includes("AS-IS under MIT")) {
      throw new Error("Exported HTML missing AI/AS-IS disclosures.");
    }

    const [pdfDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.click("#btn-export-pdf")
    ]);
    const pdfPath = path.join(ARTIFACT_DIR, "exported_guide.pdf");
    await pdfDownload.saveAs(pdfPath);
    const pdfMagic = fs.readFileSync(pdfPath).subarray(0, 5).toString("ascii");
    if (pdfMagic !== "%PDF-") {
      throw new Error(`Invalid exported PDF magic header: ${pdfMagic}`);
    }

    const shotPath = path.join(ARTIFACT_DIR, "easyread_qa.png");
    await page.screenshot({ path: shotPath, fullPage: false });

    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(`Browser errors: console=${consoleErrors.join("; ")} page=${pageErrors.join("; ")}`);
    }
    console.log(JSON.stringify({ ok: true, cards, warnings: Number(warningsText), shotPath }));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
