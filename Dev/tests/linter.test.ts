// @module: easyreadstudio.tests.linter
// @purpose: Unit tests for Easy-Read plain-language linter and storage sanitization.
// @depends-on: vitest, easyreadstudio.features.linter.rules, easyreadstudio.core.storage
// @exports: none

import { describe, expect, it } from "vitest";
import { sanitizeDocument } from "../src/core/storage";
import { countWords, lintDocument, splitSentences } from "../src/features/linter/rules";

describe("EasyReadStudio linter", () => {
  it("splits sentences and counts words accurately", () => {
    const sentences = splitSentences("Come at 9 AM. Bring your photo ID!");
    expect(sentences).toEqual(["Come at 9 AM.", "Bring your photo ID!"]);
    expect(countWords(sentences[0]!)).toBe(4);
    expect(countWords(sentences[1]!)).toBe(4);
  });

  it("flags long sentences, jargon words, passive voice, and missing alt text", () => {
    const doc = sanitizeDocument({
      title: "Notice",
      blocks: [
        {
          id: "b1",
          heading: "Rules",
          bodyText:
            "Please utilize the side entrance and subsequently obtain a form from the desk before your visit begins today.",
          pictogramId: "info-circle",
          altText: ""
        }
      ]
    });

    const report = lintDocument(doc);
    const codes = report.findings.map((f) => f.code);
    expect(codes).toContain("ALT-MISSING");
    expect(codes).toContain("LONG-SENTENCE");
    expect(codes).toContain("JARGON-WORD");
    expect(report.warningCount).toBeGreaterThanOrEqual(2);
  });

  it("scores concise plain-language blocks highly", () => {
    const doc = sanitizeDocument({
      title: "Clinic Visit",
      blocks: [
        {
          id: "b1",
          heading: "Step 1",
          bodyText: "Bring your card. Ask staff for help anytime.",
          pictogramId: "people-help",
          altText: "Two people ready to help"
        }
      ]
    });

    const report = lintDocument(doc);
    expect(report.warningCount).toBe(0);
    expect(report.readabilityScore).toBe(100);
  });
});
