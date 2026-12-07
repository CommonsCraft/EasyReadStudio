// @module: easyreadstudio.features.editor.appUi
// @purpose: Interactive two-column Easy-Read authoring workbench UI with persistent debounced aria-live status.
// @depends-on: easyreadstudio.core.types, easyreadstudio.core.storage, easyreadstudio.features.editor.ariaAnnouncer, easyreadstudio.features.editor.blockCardView
// @exports: AppPorts, mountEasyReadStudio

import { escapeHtml, sanitizeDocument } from "../../core/storage";
import type {
  DocumentLintReport,
  EasyReadBlock,
  EasyReadDocument,
  PictogramItem
} from "../../core/types";
import { createDebouncedAnnouncer } from "./ariaAnnouncer";
import { renderBlockCard } from "./blockCardView";

export interface AppPorts {
  initialDoc: EasyReadDocument;
  templates: readonly { id: string; name: string; doc: EasyReadDocument }[];
  pictograms: readonly PictogramItem[];
  getPictogramById: (id: string, extra?: readonly PictogramItem[]) => PictogramItem;
  parsePictogramPack: (raw: string) => PictogramItem[];
  collectAttributions: (
    blocks: readonly EasyReadBlock[],
    extra?: readonly PictogramItem[]
  ) => string[];
  lintDocument: (doc: EasyReadDocument) => DocumentLintReport;
  buildAccessibleHtml: (doc: EasyReadDocument, extra?: readonly PictogramItem[]) => string;
  buildAccessiblePdf: (
    doc: EasyReadDocument,
    extra?: readonly PictogramItem[]
  ) => Promise<Uint8Array>;
  onSaveDoc: (doc: EasyReadDocument) => void;
}

function triggerDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function makeSlug(title: string): string {
  const clean = title
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "");
  return clean || "easy-read-guide";
}

export function mountEasyReadStudio(root: HTMLElement, ports: AppPorts): void {
  let doc: EasyReadDocument = sanitizeDocument(structuredClone(ports.initialDoc));
  let customPackItems: PictogramItem[] = [];

  const templateOptions = ports.templates
    .map((tpl) => `<option value="${escapeHtml(tpl.id)}">${escapeHtml(tpl.name)}</option>`)
    .join("\n            ");

  root.innerHTML = `
    <header class="studio-header">
      <div class="wrap">
        <div>
          <p class="eyebrow">CommonsCraft Software · MIT · Zero Telemetry</p>
          <h1>EasyReadStudio</h1>
          <p class="subtitle">Local-first Easy-Read booklet studio with plain-language linting, open pictograms, WCAG HTML, and 2-column PDF export.</p>
        </div>
        <div class="header-actions">
          <button type="button" id="btn-export-html" class="btn btn-primary">Export WCAG HTML</button>
          <button type="button" id="btn-export-pdf" class="btn btn-primary">Export 2-Col PDF</button>
          <button type="button" id="btn-export-json" class="btn">Save JSON</button>
          <label class="btn file-btn">
            <span>Load JSON</span>
            <input id="input-import-json" type="file" accept="application/json,.json" hidden />
          </label>
          <label class="btn file-btn">
            <span>Import Symbol Pack</span>
            <input id="input-import-pack" type="file" accept="application/json,.json" hidden />
          </label>
        </div>
      </div>
    </header>

    <main id="editor-main" class="wrap layout">
      <section class="panel meta-panel" aria-label="Booklet details and readability summary">
        <div class="meta-grid">
          <label class="field-label">
            <span>Booklet title</span>
            <input id="doc-title" type="text" />
          </label>
          <label class="field-label">
            <span>Subtitle</span>
            <input id="doc-subtitle" type="text" />
          </label>
          <label class="field-label">
            <span>Organization / group</span>
            <input id="doc-org" type="text" />
          </label>
          <label class="field-label">
            <span>Load starter template</span>
            <div class="inline-row">
              <select id="select-template">${templateOptions}</select>
              <button type="button" id="btn-load-template" class="btn">Load</button>
            </div>
          </label>
        </div>

        <div class="pref-row">
          <label class="check-label">
            <input id="opt-legibility" type="checkbox" />
            <span>High-Legibility Spacing (Atkinson / Wide Tracking)</span>
          </label>
          <label class="check-label">
            <input id="opt-margins" type="checkbox" />
            <span>Wide Print Margins (1 in PDF &amp; Print CSS)</span>
          </label>
        </div>

        <div class="score-strip">
          <div class="metric"><strong>Score:</strong> <span id="metric-score">100/100</span></div>
          <div class="metric"><strong>Sections:</strong> <span id="metric-blocks">0</span></div>
          <div class="metric"><strong>Sentences:</strong> <span id="metric-sentences">0</span></div>
          <div class="metric"><strong>Avg words/sentence:</strong> <span id="metric-avg">0</span></div>
          <div class="metric"><strong>Warnings:</strong> <span id="metric-warnings">0</span></div>
        </div>
        <p id="status-banner" class="status-line" role="status" aria-live="polite">Ready. All editing stays 100% local in your browser.</p>
      </section>

      <section id="blocks-section" class="blocks-panel" aria-label="Easy-Read booklet sections"></section>
    </main>

    <footer class="studio-footer">
      <div class="wrap">
        <p>
          <strong>CommonsCraft Software</strong> is autonomously operated by <strong>Miles</strong>.
          EasyReadStudio runs 100% locally in your browser with zero accounts, zero uploads, and zero telemetry, provided strictly <strong>AS-IS</strong> under the <strong>MIT</strong> license.
        </p>
        <p class="muted">
          Editorial aid only: passing readability checks does not guarantee formal legal or medical Easy-Read certification.
        </p>
      </div>
    </footer>
  `;

  const el = <T extends HTMLElement>(id: string): T => root.querySelector<T>(`#${id}`)!;
  const announcer = createDebouncedAnnouncer(() =>
    root.querySelector<HTMLElement>("#status-banner")
  );
  const blocksSection = el<HTMLElement>("blocks-section");

  function syncLayoutPrefs(): void {
    const legibility = Boolean(doc.layoutPrefs?.highLegibilityFont);
    const margins = Boolean(doc.layoutPrefs?.widePrintMargins);
    root.classList.toggle("high-legibility", legibility);
    el<HTMLInputElement>("opt-legibility").checked = legibility;
    el<HTMLInputElement>("opt-margins").checked = margins;
  }

  function syncMetaInputs(): void {
    el<HTMLInputElement>("doc-title").value = doc.title;
    el<HTMLInputElement>("doc-subtitle").value = doc.subtitle;
    el<HTMLInputElement>("doc-org").value = doc.organization;
    syncLayoutPrefs();
  }

  function refreshMetrics(announceChange = false): DocumentLintReport {
    const report = ports.lintDocument(doc);
    el("metric-score").textContent = `${report.readabilityScore}/100`;
    el("metric-blocks").textContent = String(report.totalBlocks);
    el("metric-sentences").textContent = String(report.totalSentences);
    el("metric-avg").textContent = String(report.averageSentenceWords);
    el("metric-warnings").textContent = String(report.warningCount);
    ports.onSaveDoc(doc);
    if (announceChange) {
      announcer.announceDebounced(
        `Readability ${report.readabilityScore}/100 with ${report.warningCount} warning${report.warningCount === 1 ? "" : "s"}.`
      );
    }
    return report;
  }

  function renderBlocks(): void {
    const report = refreshMetrics(false);
    const catalog = [...ports.pictograms, ...customPackItems];
    const resolvePic = (id: string) => ports.getPictogramById(id, customPackItems);
    const cards = doc.blocks
      .map((b, i) => renderBlockCard(b, i, doc.blocks.length, report, catalog, resolvePic))
      .join("\n");
    blocksSection.innerHTML = `${cards}<div class="add-row"><button type="button" id="btn-add-block" class="btn btn-primary">+ Add Easy-Read Section</button></div>`;
    bindBlockEvents();
  }

  function bindBlockEvents(): void {
    blocksSection
      .querySelector<HTMLButtonElement>("#btn-add-block")
      ?.addEventListener("click", () => {
        doc.blocks.push({
          id: `blk-${Date.now()}`,
          heading: `${doc.blocks.length + 1}. New step`,
          bodyText: "Write one short sentence here.",
          pictogramId: "check-step",
          altText: "Check mark icon"
        });
        announcer.announceImmediate("Added a new Easy-Read section.");
        renderBlocks();
      });

    blocksSection.querySelectorAll<HTMLElement>("[data-action]").forEach((node) => {
      const action = node.dataset["action"];
      const idx = Number(node.dataset["index"] ?? "-1");
      const block = doc.blocks[idx];
      if (!block) return;

      if (action === "heading" || action === "body" || action === "alt") {
        node.addEventListener("input", (e) => {
          const val = (e.target as HTMLInputElement | HTMLTextAreaElement).value;
          if (action === "heading") block.heading = val;
          if (action === "body") block.bodyText = val;
          if (action === "alt") block.altText = val;
          refreshMetrics(true);
        });
        node.addEventListener("blur", () => renderBlocks());
      } else if (action === "pictogram") {
        node.addEventListener("change", (e) => {
          block.pictogramId = (e.target as HTMLSelectElement).value;
          delete block.customImageDataUrl;
          const pic = ports.getPictogramById(block.pictogramId, customPackItems);
          if (!block.altText.trim()) block.altText = pic.label;
          announcer.announceImmediate(`Selected pictogram: ${pic.label}.`);
          renderBlocks();
        });
      } else if (action === "upload-pic") {
        node.addEventListener("change", (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              block.customImageDataUrl = reader.result;
              block.customAttribution = `Custom image: ${file.name}`;
              if (!block.altText.trim()) block.altText = file.name.replace(/\.[^.]+$/, "");
              announcer.announceImmediate(`Loaded local image "${file.name}" (never uploaded).`);
              renderBlocks();
            }
          };
          reader.readAsDataURL(file);
        });
      } else if (action === "move-up" && idx > 0) {
        node.addEventListener("click", () => {
          [doc.blocks[idx - 1], doc.blocks[idx]] = [block, doc.blocks[idx - 1]!];
          announcer.announceImmediate(`Moved section ${idx + 1} up.`);
          renderBlocks();
        });
      } else if (action === "move-down" && idx < doc.blocks.length - 1) {
        node.addEventListener("click", () => {
          [doc.blocks[idx + 1], doc.blocks[idx]] = [block, doc.blocks[idx + 1]!];
          announcer.announceImmediate(`Moved section ${idx + 1} down.`);
          renderBlocks();
        });
      } else if (action === "delete" && doc.blocks.length > 1) {
        node.addEventListener("click", () => {
          doc.blocks.splice(idx, 1);
          announcer.announceImmediate(`Removed section ${idx + 1}.`);
          renderBlocks();
        });
      }
    });
  }

  el<HTMLInputElement>("doc-title").addEventListener("input", (e) => {
    doc.title = (e.target as HTMLInputElement).value;
    refreshMetrics(true);
  });
  el<HTMLInputElement>("doc-subtitle").addEventListener("input", (e) => {
    doc.subtitle = (e.target as HTMLInputElement).value;
    refreshMetrics(true);
  });
  el<HTMLInputElement>("doc-org").addEventListener("input", (e) => {
    doc.organization = (e.target as HTMLInputElement).value;
    refreshMetrics(true);
  });

  el<HTMLInputElement>("opt-legibility").addEventListener("change", (e) => {
    doc.layoutPrefs = {
      highLegibilityFont: (e.target as HTMLInputElement).checked,
      widePrintMargins: Boolean(doc.layoutPrefs?.widePrintMargins)
    };
    syncLayoutPrefs();
    ports.onSaveDoc(doc);
    announcer.announceImmediate(
      doc.layoutPrefs.highLegibilityFont
        ? "Enabled high-legibility typography."
        : "Disabled high-legibility typography."
    );
  });

  el<HTMLInputElement>("opt-margins").addEventListener("change", (e) => {
    doc.layoutPrefs = {
      highLegibilityFont: Boolean(doc.layoutPrefs?.highLegibilityFont),
      widePrintMargins: (e.target as HTMLInputElement).checked
    };
    syncLayoutPrefs();
    ports.onSaveDoc(doc);
    announcer.announceImmediate(
      doc.layoutPrefs.widePrintMargins
        ? "Enabled wide print margins."
        : "Standard margins restored."
    );
  });

  el("btn-load-template").addEventListener("click", () => {
    const found = ports.templates.find(
      (t) => t.id === el<HTMLSelectElement>("select-template").value
    );
    if (!found) return;
    doc = sanitizeDocument(structuredClone(found.doc));
    syncMetaInputs();
    renderBlocks();
    announcer.announceImmediate(`Loaded template: ${found.name}.`);
  });

  el("btn-export-html").addEventListener("click", () => {
    const html = ports.buildAccessibleHtml(doc, customPackItems);
    triggerDownload(
      `${makeSlug(doc.title)}.html`,
      new Blob([html], { type: "text/html;charset=utf-8" })
    );
    announcer.announceImmediate("Exported accessible WCAG HTML booklet locally.");
  });

  el("btn-export-pdf").addEventListener("click", () => {
    void ports.buildAccessiblePdf(doc, customPackItems).then((bytes) => {
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      triggerDownload(`${makeSlug(doc.title)}.pdf`, new Blob([copy], { type: "application/pdf" }));
      announcer.announceImmediate("Exported 2-column Accessible PDF locally.");
    });
  });

  el("btn-export-json").addEventListener("click", () => {
    triggerDownload(
      `${makeSlug(doc.title)}.easyread.json`,
      new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" })
    );
    announcer.announceImmediate("Saved local project JSON file.");
  });

  el<HTMLInputElement>("input-import-json").addEventListener("change", (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    void file.text().then((raw) => {
      try {
        doc = sanitizeDocument(JSON.parse(raw));
        syncMetaInputs();
        renderBlocks();
        announcer.announceImmediate(`Imported "${file.name}" locally.`);
      } catch {
        announcer.announceImmediate(`Could not parse "${file.name}" as valid JSON.`);
      }
    });
  });

  el<HTMLInputElement>("input-import-pack").addEventListener("change", (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    void file.text().then((raw) => {
      try {
        const imported = ports.parsePictogramPack(raw);
        const byId = new Map(customPackItems.map((item) => [item.id, item]));
        imported.forEach((item) => byId.set(item.id, item));
        customPackItems = Array.from(byId.values());
        renderBlocks();
        announcer.announceImmediate(`Imported ${imported.length} symbol(s) from "${file.name}".`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Invalid symbol pack JSON.";
        announcer.announceImmediate(`Symbol pack rejected: ${msg}`);
      } finally {
        input.value = "";
      }
    });
  });

  syncMetaInputs();
  renderBlocks();
}
