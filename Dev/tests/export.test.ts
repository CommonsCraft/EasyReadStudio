// @module: easyreadstudio.tests.export
// @purpose: Unit tests for accessible WCAG HTML and 2-column PDF export generators.
// @depends-on: vitest, easyreadstudio.features.export.htmlExport, easyreadstudio.features.export.pdfExport
// @exports: none

import { describe, expect, it } from "vitest";
import { createDefaultDocument } from "../src/features/editor/templates";
import { buildAccessibleHtmlDocument } from "../src/features/export/htmlExport";
import { buildAccessiblePdfBytes } from "../src/features/export/pdfExport";
import { collectAttributions, getPictogramById } from "../src/features/pictograms/catalog";

describe("EasyReadStudio exporters", () => {
  it("builds semantic WCAG HTML with AI/AS-IS disclosures and escapes user HTML", () => {
    const doc = createDefaultDocument();
    doc.title = 'Clinic <Guide> & "Notes"';
    const html = buildAccessibleHtmlDocument(doc, {
      resolvePictogram: (b) => getPictogramById(b.pictogramId),
      collectAttributions
    });

    expect(html).toContain("Clinic &lt;Guide&gt; &amp; &quot;Notes&quot;");
    expect(html).toContain("skip-link");
    expect(html).toContain("autonomously by Miles");
    expect(html).toContain("AS-IS under MIT");
    expect(html).toContain("CommonsCraft Open Pictograms (MIT)");
  });

  it("generates a valid non-empty PDF starting with %PDF header", async () => {
    const doc = createDefaultDocument();
    const bytes = await buildAccessiblePdfBytes(doc, {
      resolvePictogram: (b) => getPictogramById(b.pictogramId),
      collectAttributions
    });

    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe("%PDF-");
    expect(bytes.byteLength).toBeGreaterThan(1000);
  });
});
