// @module: easyreadstudio.main
// @purpose: Composition root wiring storage, templates, pictograms, linter, and exporters.
// @depends-on: easyreadstudio.core.storage, easyreadstudio.features.linter.rules, easyreadstudio.features.pictograms.catalog, easyreadstudio.features.export.htmlExport, easyreadstudio.features.export.pdfExport, easyreadstudio.features.editor.templates, easyreadstudio.features.editor.appUi
// @exports: none

import "./styles/main.css";
import { loadDocumentFromStorage, saveDocumentToStorage } from "./core/storage";
import type { EasyReadBlock, PictogramItem } from "./core/types";
import { mountEasyReadStudio } from "./features/editor/appUi";
import { createDefaultDocument, STARTER_TEMPLATES } from "./features/editor/templates";
import { buildAccessibleHtmlDocument } from "./features/export/htmlExport";
import { buildAccessiblePdfBytes } from "./features/export/pdfExport";
import { lintDocument } from "./features/linter/rules";
import {
  BUILTIN_PICTOGRAMS,
  collectAttributions,
  getPictogramById
} from "./features/pictograms/catalog";

function resolvePictogram(block: EasyReadBlock): PictogramItem {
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
  return getPictogramById(block.pictogramId);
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
    collectAttributions,
    lintDocument,
    buildAccessibleHtml: (doc) =>
      buildAccessibleHtmlDocument(doc, {
        resolvePictogram,
        collectAttributions
      }),
    buildAccessiblePdf: (doc) =>
      buildAccessiblePdfBytes(doc, {
        resolvePictogram,
        collectAttributions
      }),
    onSaveDoc: (doc) => {
      saveDocumentToStorage(storage, doc);
    }
  });
}
