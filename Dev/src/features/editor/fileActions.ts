// @module: easyreadstudio.features.editor.fileActions
// @purpose: Template loading, HTML/PDF/JSON export downloads, and JSON/symbol-pack import wiring.
// @depends-on: easyreadstudio.core.types, easyreadstudio.core.storage
// @exports: FileActionPorts, wireFileActionControls

import { sanitizeDocument } from "../../core/storage";
import type { EasyReadDocument, PictogramItem } from "../../core/types";

export interface FileActionPorts {
  templates: readonly { id: string; name: string; doc: EasyReadDocument }[];
  parsePictogramPack: (raw: string) => PictogramItem[];
  buildAccessibleHtml: (doc: EasyReadDocument, extra?: readonly PictogramItem[]) => string;
  buildAccessiblePdf: (
    doc: EasyReadDocument,
    extra?: readonly PictogramItem[]
  ) => Promise<Uint8Array>;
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

export function wireFileActionControls(
  el: <T extends HTMLElement>(id: string) => T,
  state: {
    getDoc: () => EasyReadDocument;
    setDoc: (next: EasyReadDocument) => void;
    getCustomPack: () => PictogramItem[];
    mergeCustomPack: (items: PictogramItem[]) => void;
    onDocumentReplaced: () => void;
    onPackUpdated: () => void;
    announce: (msg: string) => void;
  },
  ports: FileActionPorts
): void {
  el("btn-load-template").addEventListener("click", () => {
    const found = ports.templates.find(
      (t) => t.id === el<HTMLSelectElement>("select-template").value
    );
    if (!found) return;
    state.setDoc(sanitizeDocument(structuredClone(found.doc)));
    state.onDocumentReplaced();
    state.announce(`Loaded template: ${found.name}.`);
  });

  el("btn-export-html").addEventListener("click", () => {
    const doc = state.getDoc();
    const html = ports.buildAccessibleHtml(doc, state.getCustomPack());
    triggerDownload(
      `${makeSlug(doc.title)}.html`,
      new Blob([html], { type: "text/html;charset=utf-8" })
    );
    state.announce("Exported accessible WCAG HTML booklet locally.");
  });

  el("btn-export-pdf").addEventListener("click", () => {
    const doc = state.getDoc();
    void ports.buildAccessiblePdf(doc, state.getCustomPack()).then((bytes) => {
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      triggerDownload(`${makeSlug(doc.title)}.pdf`, new Blob([copy], { type: "application/pdf" }));
      state.announce("Exported 2-column Accessible PDF locally.");
    });
  });

  el("btn-export-json").addEventListener("click", () => {
    const doc = state.getDoc();
    triggerDownload(
      `${makeSlug(doc.title)}.easyread.json`,
      new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" })
    );
    state.announce("Saved local project JSON file.");
  });

  el<HTMLInputElement>("input-import-json").addEventListener("change", (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    void file.text().then((raw) => {
      try {
        state.setDoc(sanitizeDocument(JSON.parse(raw)));
        state.onDocumentReplaced();
        state.announce(`Imported "${file.name}" locally.`);
      } catch {
        state.announce(`Could not parse "${file.name}" as valid JSON.`);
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
        state.mergeCustomPack(imported);
        state.onPackUpdated();
        state.announce(`Imported ${imported.length} symbol(s) from "${file.name}".`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Invalid symbol pack JSON.";
        state.announce(`Symbol pack rejected: ${msg}`);
      } finally {
        input.value = "";
      }
    });
  });
}
