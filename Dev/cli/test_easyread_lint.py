#!/usr/bin/env python3
# @module: easyreadstudio.cli.test_easyread_lint
# @purpose: Stdlib unittest suite for the cross-platform EasyRead CLI linter.
# @depends-on: unittest, json, tempfile, pathlib, easyread_lint
# @exports: none

from __future__ import annotations

import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parent))

from easyread_lint import lint_document_dict, main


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


if __name__ == "__main__":
    unittest.main()
