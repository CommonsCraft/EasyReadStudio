// @module: easyreadstudio.tests.export
// @purpose: Unit tests for accessible WCAG HTML, embedded PNG PDF export, and layout preferences.
// @depends-on: vitest, easyreadstudio.features.export.htmlExport, easyreadstudio.features.export.pdfExport
// @exports: none

import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { createDefaultDocument } from "../src/features/editor/templates";
import { buildAccessibleHtmlDocument } from "../src/features/export/htmlExport";
import { buildAccessiblePdfBytes } from "../src/features/export/pdfExport";
import { collectAttributions, getPictogramById } from "../src/features/pictograms/catalog";

const TINY_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

describe("EasyReadStudio exporters", () => {
  it("builds semantic WCAG HTML with AI/AS-IS disclosures, escaping, and layout prefs", () => {
    const doc = createDefaultDocument();
    doc.title = 'Clinic <Guide> & "Notes"';
    doc.layoutPrefs = { highLegibilityFont: true, widePrintMargins: true };
    const html = buildAccessibleHtmlDocument(doc, {
      resolvePictogram: (b) => getPictogramById(b.pictogramId),
      collectAttributions
    });

    expect(html).toContain("Clinic &lt;Guide&gt; &amp; &quot;Notes&quot;");
    expect(html).toContain("skip-link");
    expect(html).toContain("autonomously by Miles");
    expect(html).toContain("AS-IS under MIT");
    expect(html).toContain("Atkinson Hyperlegible");
    expect(html).toContain("@page { margin: 1in; }");
  });

  it("embeds custom PNG images directly into generated PDF bytes", async () => {
    const doc = createDefaultDocument();
    doc.layoutPrefs = { highLegibilityFont: true, widePrintMargins: true };
    doc.blocks[0]!.customImageDataUrl = TINY_PNG_DATA_URL;
    doc.blocks[0]!.customAttribution = "Local Clinic Logo (CC0)";

    const bytes = await buildAccessiblePdfBytes(doc, {
      resolvePictogram: (b) => getPictogramById(b.pictogramId),
      collectAttributions
    });

    const text = new TextDecoder("latin1").decode(bytes);
    expect(text.startsWith("%PDF-")).toBe(true);
    expect(text).toContain("/Subtype /Image");
    const parsedPdf = await PDFDocument.load(bytes);
    expect(parsedPdf.getPageCount()).toBeGreaterThanOrEqual(1);
    expect(collectAttributions(doc.blocks)).toContain("Local Clinic Logo (CC0)");
  });
});
