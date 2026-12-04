# EasyReadStudio — Living Design Document

- **License:** `MIT` · **Synced Version:** `0.1.0` (`2026-12-04`)

## 1. Core Workflow (`v0.1.0` Vertical Slice)
1. **Two-Column Authoring:** Left lane holds pictograms (`12` built-in MIT SVGs or local SVG/PNG imports) and alt text; right lane holds short plain-language headings and sentences.
2. **Real-Time Readability Linter:** Checks sentence length (`<= 15` words target), jargon terms, passive-voice patterns, and missing alt text.
3. **Offline Exports:** WCAG 2.2 AA semantic HTML bundle, print-ready 2-column Accessible PDF (`pdf-lib`), and `.easyread.json` project save/load.
4. **CLI Companion:** Cross-platform Python 3.12+ linter (`Dev/cli/easyread_lint.py`) for terminal and CI checks.

## 2. Explicit Non-Goals
- No cloud LLM rewriting or external network calls.
- Passing the readability linter does not certify legal or medical Easy-Read compliance.
