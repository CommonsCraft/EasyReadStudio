#!/usr/bin/env python3
# @module: easyreadstudio.cli.test_easyread_lint
# @purpose: Stdlib unittest suite for the cross-platform EasyRead CLI linter.
# @depends-on: unittest, json, tempfile, pathlib, easyread_lint
# @exports: none

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from easyread_lint import evaluate_wcag_checklist, lint_document_dict, main


class EasyReadCliTests(unittest.TestCase):
    """Cross-platform Easy-Read CLI tests using stdlib unittest only."""

    def test_clean_document_scores_100(self) -> None:
        doc = {
            "title": "Clean Notice",
            "blocks": [
                {
                    "id": "b1",
                    "bodyText": "Arrive at 9 AM. Bring your card.",
                    "altText": "Clock icon",
                }
            ],
        }
        report = lint_document_dict(doc)
        self.assertEqual(report["warningCount"], 0)
        self.assertEqual(report["readabilityScore"], 100)

    def test_strict_cli_flags_long_sentence_and_missing_alt(self) -> None:
        payload = {
            "title": "Draft",
            "blocks": [
                {
                    "id": "b1",
                    "bodyText": (
                        "Please utilize the side entrance and subsequently obtain a form "
                        "from the front desk before your appointment begins today."
                    ),
                    "altText": "",
                }
            ],
        }
        with tempfile.TemporaryDirectory() as tmpdir:
            target = Path(tmpdir) / "sample.easyread.json"
            target.write_text(json.dumps(payload), encoding="utf-8")
            code = main([str(target), "--strict"])
            self.assertEqual(code, 1)

    def test_wcag_checklist_passes_when_jargon_is_in_glossary(self) -> None:
        doc = {
            "title": "Clinic Visit Guide",
            "glossary": [
                {
                    "id": "g1",
                    "term": "Medication",
                    "plainDefinition": "Medicine you take.",
                }
            ],
            "blocks": [
                {
                    "id": "b1",
                    "heading": "1. Bring medicine",
                    "bodyText": "Bring your medication list. Arrive early.",
                    "altText": "Medical bottle icon",
                }
            ],
        }
        report = lint_document_dict(doc)
        wcag = evaluate_wcag_checklist(doc, report)
        self.assertTrue(wcag["readyForPublish"])
        self.assertEqual(wcag["passedCount"], 8)

        with tempfile.TemporaryDirectory() as tmpdir:
            target = Path(tmpdir) / "wcag.easyread.json"
            target.write_text(json.dumps(doc), encoding="utf-8")
            code = main([str(target), "--wcag", "--strict"])
            self.assertEqual(code, 0)

    def test_bilingual_bcp47_validation(self) -> None:
        valid_doc = {
            "title": "Bilingual Notice",
            "layoutPrefs": {
                "bilingualMode": True,
                "primaryLangLabel": "English",
                "secondaryLangLabel": "Spanish (es-MX)",
            },
            "blocks": [
                {
                    "id": "b1",
                    "heading": "1. Hello",
                    "bodyText": "Arrive early.",
                    "secondaryHeading": "1. Hola",
                    "secondaryBodyText": "Llegue temprano.",
                    "altText": "Clock icon",
                }
            ],
        }
        report_ok = lint_document_dict(valid_doc)
        self.assertTrue(
            evaluate_wcag_checklist(valid_doc, report_ok)["readyForPublish"]
        )

        bad_doc = dict(valid_doc)
        bad_doc["layoutPrefs"] = {
            "bilingualMode": True,
            "primaryLangLabel": "English",
            "secondaryLangLabel": "UnknownLabel",
        }
        report_bad = lint_document_dict(bad_doc)
        wcag_bad = evaluate_wcag_checklist(bad_doc, report_bad)
        self.assertFalse(wcag_bad["readyForPublish"])
        lang_item = next(i for i in wcag_bad["items"] if i["id"] == "wcag-3-1-1")
        self.assertFalse(lang_item["passed"])


if __name__ == "__main__":
    unittest.main()
