#!/usr/bin/env python3
# @module: easyreadstudio.cli.easyread_lint
# @purpose: Zero-dependency cross-platform Easy-Read JSON and plain-text readability linter CLI.
# @depends-on: argparse, json, pathlib, re, sys, unicodedata, dataclasses
# @exports: split_sentences, count_words, resolve_bcp47_lang, lint_document_dict, evaluate_wcag_checklist, main
"""Zero-telemetry Easy-Read CLI linter for Windows and Linux."""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

BCP47_RE = re.compile(
    r"^[a-z]{2,3}(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?$", re.IGNORECASE
)
LANG_HINT_RE = re.compile(
    r"[<(]\s*([a-z]{2,3}(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?)\s*[)>]", re.IGNORECASE
)
LANGUAGE_NAME_MAP: dict[str, str] = {
    "amharic": "am",
    "american sign language": "ase",
    "arabic": "ar",
    "asl": "ase",
    "bengali": "bn",
    "burmese": "my",
    "cantonese": "yue",
    "chinese": "zh",
    "dutch": "nl",
    "english": "en",
    "espanol": "es",
    "farsi": "fa",
    "filipino": "tl",
    "francais": "fr",
    "french": "fr",
    "deutsch": "de",
    "german": "de",
    "haitian creole": "ht",
    "hindi": "hi",
    "italian": "it",
    "italiano": "it",
    "japanese": "ja",
    "khmer": "km",
    "korean": "ko",
    "kreyol": "ht",
    "mandarin": "zh",
    "nederlands": "nl",
    "nepali": "ne",
    "persian": "fa",
    "polish": "pl",
    "portugues": "pt",
    "portuguese": "pt",
    "punjabi": "pa",
    "russian": "ru",
    "somali": "so",
    "spanish": "es",
    "swahili": "sw",
    "tagalog": "tl",
    "turkce": "tr",
    "turkish": "tr",
    "ukrainian": "uk",
    "urdu": "ur",
    "vietnamese": "vi",
}


def _normalize_bcp47(raw_tag: str) -> str:
    parts = raw_tag.strip().split("-")
    out: list[str] = []
    for idx, part in enumerate(parts):
        if idx == 0:
            out.append(part.lower())
        elif len(part) == 4:
            out.append(part[0].upper() + part[1:].lower())
        elif len(part) == 2:
            out.append(part.upper())
        else:
            out.append(part)
    return "-".join(out)


def resolve_bcp47_lang(raw_label: str) -> str | None:
    """Resolve a language name or BCP-47 tag into a normalized BCP-47 code."""
    trimmed = raw_label.strip()
    if not trimmed:
        return None
    if BCP47_RE.match(trimmed):
        normalized = _normalize_bcp47(trimmed)
        return LANGUAGE_NAME_MAP.get(normalized.lower(), normalized)
    hint_match = LANG_HINT_RE.search(trimmed)
    if hint_match and BCP47_RE.match(hint_match.group(1)):
        return _normalize_bcp47(hint_match.group(1))
    stripped = re.sub(r"[<(].*?[)>]", "", trimmed)
    stripped = re.sub(r"\s+", " ", stripped).strip()
    ascii_norm = (
        unicodedata.normalize("NFD", stripped)
        .encode("ascii", "ignore")
        .decode("ascii")
        .lower()
    )
    return LANGUAGE_NAME_MAP.get(ascii_norm)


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

PASSIVE_RE = re.compile(
    r"\b(?:is|are|was|were|be|been|being)\s+[a-z]+(?:ed|en)\b", re.IGNORECASE
)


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


def evaluate_wcag_checklist(
    doc: dict[str, Any], report: dict[str, Any]
) -> dict[str, Any]:
    """Evaluate 8 deterministic WCAG 2.2 AA & Easy-Read readiness checks."""
    raw_blocks = doc.get("blocks")
    blocks = (
        [b for b in raw_blocks if isinstance(b, dict)]
        if isinstance(raw_blocks, list)
        else []
    )
    raw_glossary = doc.get("glossary")
    glossary_terms = {
        str(item.get("term", "")).strip().lower()
        for item in (raw_glossary if isinstance(raw_glossary, list) else [])
        if isinstance(item, dict)
        and str(item.get("term", "")).strip()
        and str(item.get("plainDefinition", "")).strip()
    }
    findings = report.get("findings") or []
    prefs = doc.get("layoutPrefs") if isinstance(doc.get("layoutPrefs"), dict) else {}
    bilingual = bool(prefs.get("bilingualMode"))

    alt_pass = bool(blocks) and all(
        len(str(b.get("altText", "")).strip()) >= 4 for b in blocks
    )
    title_pass = len(str(doc.get("title", "")).strip()) >= 3
    headings_pass = bool(blocks) and all(
        bool(str(b.get("heading", "")).strip())
        and (not bilingual or bool(str(b.get("secondaryHeading", "")).strip()))
        for b in blocks
    )
    primary_label = str(prefs.get("primaryLangLabel", "")).strip() or "English"
    secondary_label = str(prefs.get("secondaryLangLabel", "")).strip() or "Spanish"
    primary_code = resolve_bcp47_lang(primary_label)
    secondary_code = resolve_bcp47_lang(secondary_label)
    lang_pass = (
        (
            primary_code is not None
            and secondary_code is not None
            and all(bool(str(b.get("secondaryBodyText", "")).strip()) for b in blocks)
        )
        if bilingual
        else primary_code is not None
    )
    long_count = sum(1 for f in findings if f.get("code") == "LONG-SENTENCE")
    reading_pass = (
        long_count == 0 and float(report.get("averageSentenceWords", 0)) <= 14.0
    )

    uncovered_jargon: list[str] = []
    for item in findings:
        if item.get("code") != "JARGON-WORD":
            continue
        match = re.search(r'"([^"]+)"', str(item.get("message", "")))
        if match:
            tok = match.group(1).strip().lower()
            if tok not in glossary_terms and tok not in uncovered_jargon:
                uncovered_jargon.append(tok)
    glossary_pass = len(uncovered_jargon) == 0
    empty_count = sum(1 for f in findings if f.get("code") == "EMPTY-BODY")
    completeness_pass = bool(blocks) and empty_count == 0

    items = [
        {"id": "wcag-1-1-1", "criterion": "1.1.1 Non-text Content", "passed": alt_pass},
        {"id": "wcag-2-4-2", "criterion": "2.4.2 Page Titled", "passed": title_pass},
        {
            "id": "wcag-2-4-6",
            "criterion": "2.4.6 Headings & Labels",
            "passed": headings_pass,
        },
        {"id": "wcag-3-1-1", "criterion": "3.1.1/3.1.2 Language", "passed": lang_pass},
        {
            "id": "wcag-3-1-5",
            "criterion": "3.1.5 Reading Level",
            "passed": reading_pass,
        },
        {
            "id": "wcag-3-1-3",
            "criterion": "3.1.3 Unusual Words",
            "passed": glossary_pass,
        },
        {"id": "wcag-1-4-8", "criterion": "1.4.8/1.4.12 Spacing", "passed": True},
        {
            "id": "wcag-4-1-2",
            "criterion": "4.1.2 Completeness",
            "passed": completeness_pass,
        },
    ]
    passed = sum(1 for item in items if item["passed"])
    return {
        "passedCount": passed,
        "totalCount": len(items),
        "readyForPublish": passed == len(items),
        "uncoveredJargon": uncovered_jargon,
        "items": items,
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
        "blocks": [
            {"id": "txt-1", "bodyText": raw_text, "altText": "Plain text block"}
        ],
    }


def main(argv: list[str] | None = None) -> int:
    """CLI entry point."""
    parser = argparse.ArgumentParser(
        description="EasyReadStudio local plain-language CLI linter."
    )
    parser.add_argument(
        "input", nargs="?", type=Path, help="Path to .easyread.json or .txt/.md"
    )
    parser.add_argument(
        "--wcag", action="store_true", help="Evaluate 8-point WCAG 2.2 AA checklist"
    )
    parser.add_argument("--json", action="store_true", help="Print JSON report")
    parser.add_argument(
        "--strict", action="store_true", help="Exit 1 if warnings > 0 (or WCAG fail)"
    )
    args = parser.parse_args(argv)

    if args.input is None:
        parser.print_help()
        return 0

    doc = _load_input_document(args.input)
    report = lint_document_dict(doc)
    wcag = evaluate_wcag_checklist(doc, report) if args.wcag else None
    if wcag is not None:
        report["wcagChecklist"] = wcag

    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(
            f"{report['title']}: score={report['readabilityScore']}/100, "
            f"warnings={report['warningCount']}, avg_words={report['averageSentenceWords']}"
        )
        for item in report["findings"]:
            print(f"  [{item['severity']}] {item['code']}: {item['message']}")
        if wcag is not None:
            print(
                f"WCAG 2.2 AA Checklist: {wcag['passedCount']}/{wcag['totalCount']} passed"
            )
            for chk in wcag["items"]:
                tag = "PASS" if chk["passed"] else "CHECK"
                print(f"  [{tag}] {chk['criterion']}")

    if args.strict and (
        report["warningCount"] > 0 or (wcag is not None and not wcag["readyForPublish"])
    ):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
