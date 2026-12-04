// @module: easyreadstudio.features.editor.appUi
// @purpose: Interactive two-column Easy-Read authoring workbench UI and event bindings.
// @depends-on: easyreadstudio.core.types, easyreadstudio.core.storage
// @exports: AppPorts, mountEasyReadStudio

import { escapeHtml, sanitizeDocument } from "../../core/storage";
import type {
  DocumentLintReport,
  EasyReadBlock,
  EasyReadDocument,
  PictogramItem
} from "../../core/types";

export interface AppPorts {
  initialDoc: EasyReadDocument;
  templates: readonly { id: string; name: string; doc: EasyReadDocument }[];
  pictograms: readonly PictogramItem[];
  getPictogramById: (id: string) => PictogramItem;
  collectAttributions: (blocks: readonly EasyReadBlock[]) => string[];
  lintDocument: (doc: EasyReadDocument) => DocumentLintReport;
  buildAccessibleHtml: (doc: EasyReadDocument) => string;
  buildAccessiblePdf: (doc: EasyReadDocument) => Promise<Uint8Array>;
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
  let doc: EasyReadDocument = structuredClone(ports.initialDoc);
  let statusText = "Ready. All editing stays 100% local in your browser.";

  function renderBlockCard(
    block: EasyReadBlock,
    index: number,
    report: DocumentLintReport
  ): string {
    const pic = ports.getPictogramById(block.pictogramId);
    const blockFindings = report.findings.filter((f) => f.blockId === block.id);
    const optionsHtml = ports.pictograms
      .map((item) => {
        const selected = item.id === block.pictogramId ? " selected" : "";
        return `<option value="${escapeHtml(item.id)}"${selected}>${escapeHtml(item.label)} (${escapeHtml(item.category)})</option>`;
      })
      .join("\n              ");

    const previewHtml = block.customImageDataUrl
      ? `<img src="${escapeHtml(block.customImageDataUrl)}" alt="${escapeHtml(block.altText || pic.label)}" />`
      : pic.svgMarkup;

    const findingsHtml =
      blockFindings.length === 0
        ? `<p class="lint-ok">Plain-language checks passed for this section.</p>`
        : `<ul class="lint-list">
            ${blockFindings
              .map(
                (f) =>
                  `<li class="lint-${f.severity}"><strong>${escapeHtml(f.code)}:</strong> ${escapeHtml(f.message)} ${f.suggestion ? `<em>${escapeHtml(f.suggestion)}</em>` : ""}</li>`
              )
              .join("\n            ")}
          </ul>`;

    return `
      <article class="block-card" data-block-id="${escapeHtml(block.id)}">
        <div class="block-pic-lane">
          <div class="pic-frame" aria-hidden="true">${previewHtml}</div>
          <label class="field-label">
            <span>Pictogram</span>
            <select data-action="pictogram" data-index="${index}">
              ${optionsHtml}
            </select>
          </label>
          <label class="field-label">
            <span>Custom SVG/PNG (local only)</span>
            <input type="file" accept="image/png,image/svg+xml,image/jpeg" data-action="upload-pic" data-index="${index}" />
          </label>
          <label class="field-label">
            <span>Alt text (screen readers)</span>
            <input type="text" data-action="alt" data-index="${index}" value="${escapeHtml(block.altText)}" placeholder="Describe the symbol" />
          </label>
        </div>
        <div class="block-text-lane">
          <div class="block-toolbar">
            <span class="badge">Section ${index + 1}</span>
            <div class="btn-group">
              <button type="button" class="btn-sm" data-action="move-up" data-index="${index}" ${index === 0 ? "disabled" : ""}>Up</button>
              <button type="button" class="btn-sm" data-action="move-down" data-index="${index}" ${index === doc.blocks.length - 1 ? "disabled" : ""}>Down</button>
              <button type="button" class="btn-sm btn-danger" data-action="delete" data-index="${index}" ${doc.blocks.length <= 1 ? "disabled" : ""}>Remove</button>
            </div>
          </div>
          <label class="field-label">
            <span>Section heading</span>
            <input type="text" data-action="heading" data-index="${index}" value="${escapeHtml(block.heading)}" placeholder="Short clear heading" />
          </label>
          <label class="field-label">
            <span>Plain-language sentences (aim for 15 words or fewer each)</span>
            <textarea rows="4" data-action="body" data-index="${index}" placeholder="One idea per sentence.">${escapeHtml(block.bodyText)}</textarea>
          </label>
          ${findingsHtml}
        </div>
      </article>
    `;
  }

  function render(): void {
    const report = ports.lintDocument(doc);
    const blocksHtml = doc.blocks.map((b, i) => renderBlockCard(b, i, report)).join("\n");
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
          </div>
        </div>
      </header>

      <main id="editor-main" class="wrap layout">
        <section class="panel meta-panel" aria-label="Booklet details and readability summary">
          <div class="meta-grid">
            <label class="field-label">
              <span>Booklet title</span>
              <input id="doc-title" type="text" value="${escapeHtml(doc.title)}" />
            </label>
            <label class="field-label">
              <span>Subtitle</span>
              <input id="doc-subtitle" type="text" value="${escapeHtml(doc.subtitle)}" />
            </label>
            <label class="field-label">
              <span>Organization / group</span>
              <input id="doc-org" type="text" value="${escapeHtml(doc.organization)}" />
            </label>
            <label class="field-label">
              <span>Load starter template</span>
              <div class="inline-row">
                <select id="select-template">
                  ${templateOptions}
                </select>
                <button type="button" id="btn-load-template" class="btn">Load</button>
              </div>
            </label>
          </div>

          <div class="score-strip" aria-live="polite">
            <div class="metric"><strong>Score:</strong> <span id="metric-score">${report.readabilityScore}/100</span></div>
            <div class="metric"><strong>Sections:</strong> ${report.totalBlocks}</div>
            <div class="metric"><strong>Sentences:</strong> ${report.totalSentences}</div>
            <div class="metric"><strong>Avg words/sentence:</strong> ${report.averageSentenceWords}</div>
            <div class="metric"><strong>Warnings:</strong> <span id="metric-warnings">${report.warningCount}</span></div>
          </div>
          <p id="status-banner" class="status-line" role="status" aria-live="polite">${escapeHtml(statusText)}</p>
        </section>

        <section class="blocks-panel" aria-label="Easy-Read booklet sections">
          ${blocksHtml}
          <div class="add-row">
            <button type="button" id="btn-add-block" class="btn btn-primary">+ Add Easy-Read Section</button>
          </div>
        </section>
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

    bindEvents();
  }

  function refreshMetricsOnly(): void {
    const report = ports.lintDocument(doc);
    const scoreEl = root.querySelector<HTMLElement>("#metric-score");
    const warnEl = root.querySelector<HTMLElement>("#metric-warnings");
    if (scoreEl) {
      scoreEl.textContent = `${report.readabilityScore}/100`;
    }
    if (warnEl) {
      warnEl.textContent = String(report.warningCount);
    }
    ports.onSaveDoc(doc);
  }

  function bindEvents(): void {
    root.querySelector<HTMLInputElement>("#doc-title")?.addEventListener("input", (e) => {
      doc.title = (e.target as HTMLInputElement).value;
      refreshMetricsOnly();
    });
    root.querySelector<HTMLInputElement>("#doc-subtitle")?.addEventListener("input", (e) => {
      doc.subtitle = (e.target as HTMLInputElement).value;
      refreshMetricsOnly();
    });
    root.querySelector<HTMLInputElement>("#doc-org")?.addEventListener("input", (e) => {
      doc.organization = (e.target as HTMLInputElement).value;
      refreshMetricsOnly();
    });

    root.querySelector<HTMLButtonElement>("#btn-load-template")?.addEventListener("click", () => {
      const select = root.querySelector<HTMLSelectElement>("#select-template");
      const found = ports.templates.find((t) => t.id === select?.value);
      if (found) {
        doc = structuredClone(found.doc);
        statusText = `Loaded template: ${found.name}.`;
        ports.onSaveDoc(doc);
        render();
      }
    });

    root.querySelector<HTMLButtonElement>("#btn-add-block")?.addEventListener("click", () => {
      doc.blocks.push({
        id: `blk-${Date.now()}`,
        heading: `${doc.blocks.length + 1}. New step`,
        bodyText: "Write one short sentence here.",
        pictogramId: "check-step",
        altText: "Check mark icon"
      });
      statusText = "Added a new Easy-Read section.";
      ports.onSaveDoc(doc);
      render();
    });

    root.querySelectorAll<HTMLElement>("[data-action]").forEach((el) => {
      const action = el.dataset["action"];
      const idx = Number(el.dataset["index"] ?? "-1");
      const block = doc.blocks[idx];
      if (!block) {
        return;
      }

      if (action === "heading" || action === "body" || action === "alt") {
        el.addEventListener("input", (e) => {
          const val = (e.target as HTMLInputElement | HTMLTextAreaElement).value;
          if (action === "heading") block.heading = val;
          if (action === "body") block.bodyText = val;
          if (action === "alt") block.altText = val;
          refreshMetricsOnly();
        });
        el.addEventListener("blur", () => render());
      } else if (action === "pictogram") {
        el.addEventListener("change", (e) => {
          block.pictogramId = (e.target as HTMLSelectElement).value;
          delete block.customImageDataUrl;
          const pic = ports.getPictogramById(block.pictogramId);
          if (!block.altText.trim()) {
            block.altText = pic.label;
          }
          ports.onSaveDoc(doc);
          render();
        });
      } else if (action === "upload-pic") {
        el.addEventListener("change", (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              block.customImageDataUrl = reader.result;
              block.customAttribution = `Custom image: ${file.name}`;
              if (!block.altText.trim()) {
                block.altText = file.name.replace(/\.[^.]+$/, "");
              }
              statusText = `Loaded local image "${file.name}" (never uploaded).`;
              ports.onSaveDoc(doc);
              render();
            }
          };
          reader.readAsDataURL(file);
        });
      } else if (action === "move-up" && idx > 0) {
        el.addEventListener("click", () => {
          const prev = doc.blocks[idx - 1]!;
          doc.blocks[idx - 1] = block;
          doc.blocks[idx] = prev;
          ports.onSaveDoc(doc);
          render();
        });
      } else if (action === "move-down" && idx < doc.blocks.length - 1) {
        el.addEventListener("click", () => {
          const next = doc.blocks[idx + 1]!;
          doc.blocks[idx + 1] = block;
          doc.blocks[idx] = next;
          ports.onSaveDoc(doc);
          render();
        });
      } else if (action === "delete" && doc.blocks.length > 1) {
        el.addEventListener("click", () => {
          doc.blocks.splice(idx, 1);
          statusText = `Removed section ${idx + 1}.`;
          ports.onSaveDoc(doc);
          render();
        });
      }
    });

    root.querySelector<HTMLButtonElement>("#btn-export-html")?.addEventListener("click", () => {
      const html = ports.buildAccessibleHtml(doc);
      triggerDownload(
        `${makeSlug(doc.title)}.html`,
        new Blob([html], { type: "text/html;charset=utf-8" })
      );
      statusText = "Exported accessible WCAG HTML booklet locally.";
      render();
    });

    root.querySelector<HTMLButtonElement>("#btn-export-pdf")?.addEventListener("click", () => {
      void ports.buildAccessiblePdf(doc).then((bytes) => {
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        triggerDownload(
          `${makeSlug(doc.title)}.pdf`,
          new Blob([copy], { type: "application/pdf" })
        );
        statusText = "Exported 2-column Accessible PDF locally.";
        render();
      });
    });

    root.querySelector<HTMLButtonElement>("#btn-export-json")?.addEventListener("click", () => {
      const json = JSON.stringify(doc, null, 2);
      triggerDownload(
        `${makeSlug(doc.title)}.easyread.json`,
        new Blob([json], { type: "application/json" })
      );
      statusText = "Saved local project JSON file.";
      render();
    });

    root.querySelector<HTMLInputElement>("#input-import-json")?.addEventListener("change", (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      void file.text().then((raw) => {
        try {
          const parsed: unknown = JSON.parse(raw);
          doc = sanitizeDocument(parsed);
          statusText = `Imported "${file.name}" locally.`;
          ports.onSaveDoc(doc);
          render();
        } catch {
          statusText = `Could not parse "${file.name}" as valid JSON.`;
          render();
        }
      });
    });
  }

  render();
}
