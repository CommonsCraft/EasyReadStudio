# Changelog

All notable changes to EasyReadStudio are documented in this file.

## [Unreleased]

## [0.1.1] - 2026-12-04

### Fixed
- Aligned GitHub Actions CI and GitHub Pages workflows with `pnpm` v12 and `pnpm-workspace.yaml` build permissions (removed deprecated `--allow-build=esbuild` CLI flag on CI runners).
- Added `404.html` and `sitemap.xml` generation alongside `.nojekyll` and `robots.txt` in the GitHub Pages deployment workflow.

## [0.1.0] - 2026-12-04

### Added
- Two-column Easy-Read booklet workbench with 12 built-in MIT SVG pictograms and local custom image import.
- Real-time plain-language readability linter (sentence length, jargon suggestions, passive-voice heuristic, alt-text checks).
- Offline WCAG 2.2 AA semantic HTML export, print-ready 2-column Accessible PDF export (`pdf-lib`), and `.easyread.json` project save/load.
- Cross-platform zero-dependency Python CLI linter (`Dev/cli/easyread_lint.py`) verified on Windows and Linux.
