// @module: easyreadstudio.main
// @purpose: Composition root wiring storage, templates, pictograms, pack import, linter, and exporters.
// @depends-on: easyreadstudio.core.storage, easyreadstudio.features.linter.rules, easyreadstudio.features.linter.wcagChecklist, easyreadstudio.features.pictograms.catalog, easyreadstudio.features.pictograms.packImport, easyreadstudio.features.export.htmlExport, easyreadstudio.features.export.pdfExport, easyreadstudio.features.editor.templates, easyreadstudio.features.editor.appUi
// @exports: none

import "./styles/main.css";
import { registerOfflineSw } from "./core/pwaRegister";
import { loadDocumentFromStorage, saveDocumentToStorage } from "./core/storage";
import type { EasyReadBlock, PictogramItem } from "./core/types";
import { mountEasyReadStudio } from "./features/editor/appUi";
import { createDefaultDocument, STARTER_TEMPLATES } from "./features/editor/templates";
import { buildAccessibleHtmlDocument } from "./features/export/htmlExport";
import { buildAccessiblePdfBytes } from "./features/export/pdfExport";
import { lintDocument } from "./features/linter/rules";
import { evaluateWcagChecklist } from "./features/linter/wcagChecklist";
import {
  BUILTIN_PICTOGRAMS,
  collectAttributions,
  getPictogramById
} from "./features/pictograms/catalog";
import { parsePictogramPackJson } from "./features/pictograms/packImport";

function resolvePictogram(
  block: EasyReadBlock,
  extra: readonly PictogramItem[] = []
): PictogramItem {
  if (block.customImageDataUrl) {
    return {
      id: "custom",
      label: block.altText || "Custom Image",
      category: "Custom",
      svgMarkup: "",
      attribution: block.customAttribution || "Custom local image",
      license: "User-supplied",
      isCustom: true
    };
  }
  return getPictogramById(block.pictogramId, extra);
}

const appRoot = document.querySelector<HTMLElement>("#app");
if (appRoot) {
  const storage = typeof window !== "undefined" ? window.localStorage : null;
  const initialDoc = loadDocumentFromStorage(storage) ?? createDefaultDocument();

  mountEasyReadStudio(appRoot, {
    initialDoc,
    templates: STARTER_TEMPLATES,
    pictograms: BUILTIN_PICTOGRAMS,
    getPictogramById,
    parsePictogramPack: parsePictogramPackJson,
    collectAttributions,
    lintDocument,
    evaluateWcagChecklist,
    buildAccessibleHtml: (doc, extra = []) =>
      buildAccessibleHtmlDocument(doc, {
        resolvePictogram: (b) => resolvePictogram(b, extra),
        collectAttributions: (blocks) => collectAttributions(blocks, extra)
      }),
    buildAccessiblePdf: (doc, extra = []) =>
      buildAccessiblePdfBytes(doc, {
        resolvePictogram: (b) => resolvePictogram(b, extra),
        collectAttributions: (blocks) => collectAttributions(blocks, extra)
      }),
    onSaveDoc: (doc) => {
      saveDocumentToStorage(storage, doc);
    }
  });
  registerOfflineSw();
}
