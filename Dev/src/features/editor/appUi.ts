// @module: easyreadstudio.features.editor.appUi
// @purpose: Interactive Easy-Read authoring workbench UI with bilingual layout and persistent debounced aria-live status.
// @depends-on: easyreadstudio.core.types, easyreadstudio.core.storage, easyreadstudio.features.editor.ariaAnnouncer, easyreadstudio.features.editor.blockCardView, easyreadstudio.features.editor.shellTemplate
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
import { buildWorkbenchShellHtml } from "./shellTemplate";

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

  root.innerHTML = buildWorkbenchShellHtml(templateOptions);

  const el = <T extends HTMLElement>(id: string): T => root.querySelector<T>(`#${id}`)!;
  const announcer = createDebouncedAnnouncer(() =>
    root.querySelector<HTMLElement>("#status-banner")
  );
  const blocksSection = el<HTMLElement>("blocks-section");

  function getLayoutPrefs() {
    return {
      highLegibilityFont: Boolean(doc.layoutPrefs?.highLegibilityFont),
      widePrintMargins: Boolean(doc.layoutPrefs?.widePrintMargins),
      bilingualMode: Boolean(doc.layoutPrefs?.bilingualMode),
      primaryLangLabel: doc.layoutPrefs?.primaryLangLabel?.trim() || "English",
      secondaryLangLabel: doc.layoutPrefs?.secondaryLangLabel?.trim() || "Spanish"
    };
  }

  function syncLayoutPrefs(): void {
    const prefs = getLayoutPrefs();
    root.classList.toggle("high-legibility", prefs.highLegibilityFont);
    el<HTMLInputElement>("opt-legibility").checked = prefs.highLegibilityFont;
    el<HTMLInputElement>("opt-margins").checked = prefs.widePrintMargins;
    el<HTMLInputElement>("opt-bilingual").checked = prefs.bilingualMode;
    el("bilingual-lang-row").hidden = !prefs.bilingualMode;
    el<HTMLInputElement>("doc-lang-primary").value = prefs.primaryLangLabel;
    el<HTMLInputElement>("doc-lang-secondary").value = prefs.secondaryLangLabel;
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
    const prefs = getLayoutPrefs();
    const catalog = [...ports.pictograms, ...customPackItems];
    const resolvePic = (id: string) => ports.getPictogramById(id, customPackItems);
    const bilingual = {
      enabled: prefs.bilingualMode,
      primaryLabel: prefs.primaryLangLabel,
      secondaryLabel: prefs.secondaryLangLabel
    };
    const cards = doc.blocks
      .map((b, i) =>
        renderBlockCard(b, i, doc.blocks.length, report, catalog, resolvePic, bilingual)
      )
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

      if (
        action === "heading" ||
        action === "body" ||
        action === "alt" ||
        action === "sec-heading" ||
        action === "sec-body"
      ) {
        node.addEventListener("input", (e) => {
          const val = (e.target as HTMLInputElement | HTMLTextAreaElement).value;
          if (action === "heading") block.heading = val;
          if (action === "body") block.bodyText = val;
          if (action === "alt") block.altText = val;
          if (action === "sec-heading") block.secondaryHeading = val;
          if (action === "sec-body") block.secondaryBodyText = val;
          refreshMetrics(action === "heading" || action === "body" || action === "alt");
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
      ...getLayoutPrefs(),
      highLegibilityFont: (e.target as HTMLInputElement).checked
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
      ...getLayoutPrefs(),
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

  el<HTMLInputElement>("opt-bilingual").addEventListener("change", (e) => {
    doc.layoutPrefs = {
      ...getLayoutPrefs(),
      bilingualMode: (e.target as HTMLInputElement).checked
    };
    syncLayoutPrefs();
    renderBlocks();
    announcer.announceImmediate(
      doc.layoutPrefs.bilingualMode
        ? "Enabled bilingual side-by-side layout."
        : "Switched back to single-language layout."
    );
  });

  const updateLangLabel = (which: "primary" | "secondary", value: string): void => {
    const prefs = getLayoutPrefs();
    doc.layoutPrefs = {
      ...prefs,
      primaryLangLabel: which === "primary" ? value.trim() || "English" : prefs.primaryLangLabel,
      secondaryLangLabel:
        which === "secondary" ? value.trim() || "Spanish" : prefs.secondaryLangLabel
    };
    ports.onSaveDoc(doc);
  };
  el<HTMLInputElement>("doc-lang-primary").addEventListener("input", (e) =>
    updateLangLabel("primary", (e.target as HTMLInputElement).value)
  );
  el<HTMLInputElement>("doc-lang-primary").addEventListener("blur", () => renderBlocks());
  el<HTMLInputElement>("doc-lang-secondary").addEventListener("input", (e) =>
    updateLangLabel("secondary", (e.target as HTMLInputElement).value)
  );
  el<HTMLInputElement>("doc-lang-secondary").addEventListener("blur", () => renderBlocks());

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
