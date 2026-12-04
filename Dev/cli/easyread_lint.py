#!/usr/bin/env python3
# @module: easyreadstudio.cli.easyread_lint
# @purpose: Zero-dependency cross-platform Easy-Read JSON and plain-text readability linter CLI.
# @depends-on: argparse, json, pathlib, re, sys, dataclasses
# @exports: split_sentences, count_words, lint_document_dict, main
"""Zero-telemetry Easy-Read CLI linter for Windows and Linux."""

from __future__ import annotations

import argparse
from dataclasses import asdict, dataclass
import json
from pathlib import Path
import re
import sys
from typing import Any

PLAIN_WORDS: dict[str, str] = {
    "utilize": "use",
    "subsequently": "then",
    "commence": "start",
    "approximately": "about",
    "pursuant": "under",
    "notify": "tell",
    "assistance": "help",
    "sufficient": "enough",
    "terminate": "end",
    "facilitate": "help",
    "medication": "medicine",
    "obtain": "get",
}

PASSIVE_RE = re.compile(r"\b(?:is|are|was|were|be|been|being)\s+[a-z]+(?:ed|en)\b", re.IGNORECASE)


@dataclass(slots=True, frozen=True)
class CliFinding:
    """Single Easy-Read lint finding."""

    block_index: int
    code: str
    severity: str
    message: str


def split_sentences(text: str) -> list[str]:
    """Split block text into sentences by punctuation or newlines."""
    parts = re.split(r"(?<=[.!?])\s+|\n+", text)
    return [part.strip() for part in parts if part.strip()]


def count_words(sentence: str) -> int:
    """Count word tokens in a single sentence."""
    tokens = [tok for tok in sentence.strip().split() if re.search(r"[A-Za-z0-9]", tok)]
    return len(tokens)


def lint_document_dict(doc: dict[str, Any]) -> dict[str, Any]:
    """Lint an EasyReadStudio JSON document dictionary deterministically."""
    blocks = doc.get("blocks")
    if not isinstance(blocks, list):
        blocks = []

    findings: list[CliFinding] = []
    word_counts: list[int] = []

    for idx, raw_block in enumerate(blocks):
        if not isinstance(raw_block, dict):
            continue
        alt_text = str(raw_block.get("altText", "")).strip()
        if not alt_text:
            findings.append(
                CliFinding(
                    block_index=idx,
                    code="ALT-MISSING",
                    severity="warn",
                    message=f"Block {idx + 1} is missing pictogram altText.",
                )
            )

        body_text = str(raw_block.get("bodyText", ""))
        sentences = split_sentences(body_text)
        if not sentences:
            findings.append(
                CliFinding(
                    block_index=idx,
                    code="EMPTY-BODY",
                    severity="warn",
                    message=f"Block {idx + 1} has empty bodyText.",
                )
            )
        for sentence in sentences:
            words = count_words(sentence)
            word_counts.append(words)
            if words > 15:
                findings.append(
                    CliFinding(
                        block_index=idx,
                        code="LONG-SENTENCE",
                        severity="warn",
                        message=f"Block {idx + 1} has a {words}-word sentence (> 15 words).",
                    )
                )
            for token in re.findall(r"[a-z]+", sentence.lower()):
                if token in PLAIN_WORDS:
                    findings.append(
                        CliFinding(
                            block_index=idx,
                            code="JARGON-WORD",
                            severity="info",
                            message=f'Block {idx + 1} uses "{token}" (prefer "{PLAIN_WORDS[token]}").',
                        )
                    )
            if PASSIVE_RE.search(sentence):
                findings.append(
                    CliFinding(
                        block_index=idx,
                        code="PASSIVE-VOICE",
                        severity="info",
                        message=f"Block {idx + 1} may use passive voice.",
                    )
                )

    warnings = sum(1 for item in findings if item.severity == "warn")
    infos = sum(1 for item in findings if item.severity == "info")
    score = 0 if not blocks else max(10, min(100, 100 - warnings * 12 - infos * 4))
    avg_words = round(sum(word_counts) / len(word_counts), 1) if word_counts else 0.0

    return {
        "title": str(doc.get("title", "Untitled")),
        "totalBlocks": len(blocks),
        "totalSentences": len(word_counts),
        "averageSentenceWords": avg_words,
        "warningCount": warnings,
        "readabilityScore": score,
        "findings": [asdict(item) for item in findings],
    }


def _load_input_document(input_path: Path) -> dict[str, Any]:
    raw_text = input_path.read_text(encoding="utf-8")
    if input_path.suffix.lower() == ".json":
        parsed = json.loads(raw_text)
        if not isinstance(parsed, dict):
            raise ValueError("JSON input must be an EasyReadDocument object.")
        return parsed
    return {
        "title": input_path.stem,
        "blocks": [{"id": "txt-1", "bodyText": raw_text, "altText": "Plain text block"}],
    }


def main(argv: list[str] | None = None) -> int:
    """CLI entry point."""
    parser = argparse.ArgumentParser(description="EasyReadStudio local plain-language CLI linter.")
    parser.add_argument("input", nargs="?", type=Path, help="Path to .easyread.json or .txt/.md")
    parser.add_argument("--json", action="store_true", help="Print JSON report")
    parser.add_argument("--strict", action="store_true", help="Exit 1 if warnings > 0")
    args = parser.parse_args(argv)

    if args.input is None:
        parser.print_help()
        return 0

    report = lint_document_dict(_load_input_document(args.input))
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(
            f"{report['title']}: score={report['readabilityScore']}/100, "
            f"warnings={report['warningCount']}, avg_words={report['averageSentenceWords']}"
        )
        for item in report["findings"]:
            print(f"  [{item['severity']}] {item['code']}: {item['message']}")

    if args.strict and report["warningCount"] > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
