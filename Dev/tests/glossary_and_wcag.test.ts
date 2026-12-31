// @module: easyreadstudio.tests.glossary_and_wcag
// @purpose: Unit tests for v1.0.0 multi-booklet templates, glossary builder/exports, and WCAG 2.2 AA checklist.
// @depends-on: vitest, easyreadstudio.core.storage, easyreadstudio.features.editor.templates, easyreadstudio.features.editor.glossaryView, easyreadstudio.features.linter.rules, easyreadstudio.features.linter.wcagChecklist, easyreadstudio.features.export.htmlExport, easyreadstudio.features.export.pdfExport, easyreadstudio.features.pictograms.catalog
// @exports: none

import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { sanitizeDocument } from "../src/core/storage";
import { findSuggestedGlossaryEntries } from "../src/features/editor/glossaryView";
import { STARTER_TEMPLATES } from "../src/features/editor/templates";
import { buildAccessibleHtmlDocument } from "../src/features/export/htmlExport";
import { buildAccessiblePdfBytes } from "../src/features/export/pdfExport";
import { lintDocument } from "../src/features/linter/rules";
import { evaluateWcagChecklist } from "../src/features/linter/wcagChecklist";
import { collectAttributions, getPictogramById } from "../src/features/pictograms/catalog";

describe("EasyReadStudio v1.0.0 templates, glossary & WCAG 2.2 AA suite", () => {
  it("ships 5 clean starter templates scoring 100/100 and passing WCAG checks", () => {
    expect(STARTER_TEMPLATES).toHaveLength(5);
    for (const tpl of STARTER_TEMPLATES) {
      const lint = lintDocument(tpl.doc);
      expect(lint.warningCount).toBe(0);
      expect(lint.readabilityScore).toBe(100);
      const wcag = evaluateWcagChecklist(tpl.doc, lint);
      expect(wcag.readyForPublish).toBe(true);
      expect(wcag.passedCount).toBe(8);
    }
  });

  it("suggests jargon glossary entries and marks WCAG 3.1.3 passed once defined", () => {
    const doc = sanitizeDocument({
      title: "Pharmacy Visit Guide",
      blocks: [
        {
          id: "b1",
          heading: "1. Bring your list",
          bodyText: "Bring your medication list. Notify the counter.",
          altText: "Pharmacy cross symbol"
        }
      ]
    });

    const initialReport = lintDocument(doc);
    const initialWcag = evaluateWcagChecklist(doc, initialReport);
    expect(initialWcag.readyForPublish).toBe(false);
    expect(initialWcag.items.find((i) => i.id === "wcag-3-1-3")?.passed).toBe(false);

    const suggestions = findSuggestedGlossaryEntries(doc);
    expect(suggestions.map((s) => s.term.toLowerCase())).toEqual(["medication", "notify"]);
    doc.glossary = suggestions;

    const updatedWcag = evaluateWcagChecklist(doc, initialReport);
    expect(updatedWcag.readyForPublish).toBe(true);
    expect(updatedWcag.passedCount).toBe(8);
  });

  it("renders Hard Words Explained glossary in WCAG HTML and PDF exports", async () => {
    const doc = sanitizeDocument(structuredClone(STARTER_TEMPLATES[2]!.doc));
    const html = buildAccessibleHtmlDocument(doc, {
      resolvePictogram: (b) => getPictogramById(b.pictogramId),
      collectAttributions
    });
    expect(html).toContain("Hard Words Explained (Glossary)");
    expect(html).toContain("Landlord");

    const withGlossaryPdf = await buildAccessiblePdfBytes(doc, {
      resolvePictogram: (b) => getPictogramById(b.pictogramId),
      collectAttributions
    });
    const parsedWith = await PDFDocument.load(withGlossaryPdf);
    expect(parsedWith.getPageCount()).toBeGreaterThanOrEqual(1);

    const withoutGlossaryDoc = { ...doc, glossary: [] };
    const withoutGlossaryPdf = await buildAccessiblePdfBytes(withoutGlossaryDoc, {
      resolvePictogram: (b) => getPictogramById(b.pictogramId),
      collectAttributions
    });
    expect(withGlossaryPdf.byteLength).toBeGreaterThan(withoutGlossaryPdf.byteLength);
  });

  it("fails WCAG 3.1.2 when a bilingual language label has no recognized BCP-47 code", () => {
    const doc = sanitizeDocument({
      title: "Bilingual Test Guide",
      layoutPrefs: {
        highLegibilityFont: false,
        widePrintMargins: false,
        bilingualMode: true,
        primaryLangLabel: "English",
        secondaryLangLabel: "UnknownDialectic"
      },
      blocks: [
        {
          id: "b1",
          heading: "1. Hello",
          bodyText: "Say hello.",
          secondaryHeading: "1. Hola",
          secondaryBodyText: "Di hola.",
          altText: "Info icon"
        }
      ]
    });
    const lint = lintDocument(doc);
    const wcag = evaluateWcagChecklist(doc, lint);
    expect(wcag.readyForPublish).toBe(false);
    expect(wcag.items.find((i) => i.id === "wcag-3-1-1")?.passed).toBe(false);
  });
});
