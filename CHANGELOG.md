# Changelog

All notable changes to EasyReadStudio are documented in this file.

## [Unreleased]

## [0.3.0] - 2026-12-10

### Added
- Bilingual side-by-side layout toggle (`bilingualMode`) with customizable primary and secondary language labels across editor cards, WCAG HTML exports, and 2-language PDF columns.
- Offline PWA web manifest (`manifest.webmanifest`), vector icon (`icon.svg`), and local-first cache service worker (`sw.js`) for clinic/community tablets without steady connectivity.

## [0.2.0] - 2026-12-07

### Added
- Embedded local PNG/JPG image rendering directly inside exported 2-column PDF pictogram frames via `pdf-lib`.
- Safe local JSON symbol pack importer (`parsePictogramPackJson`) rejecting `<script>` / event-handler payloads and preserving per-pack CC-BY attribution footers.
- High-legibility font spacing (`Atkinson Hyperlegible` fallback + wider tracking/line height) and wide print margins (`1 in` PDF / print CSS) toggles saved per document.
- Persistent debounced `aria-live` status announcer (`ariaAnnouncer.ts`) preventing screen-reader stutter during continuous typing.

### Changed
- Routine workspace hygiene (`2026-12-06`): purged 8.11 KB of disposable caches.

## [0.1.1] - 2026-12-04

### Fixed
- Aligned GitHub Actions CI/Pages workflows with `pnpm` v12 and generated `404.html` and `sitemap.xml` for GitHub Pages.

## [0.1.0] - 2026-12-04

### Added
- Initial vertical slice: 2-column booklet editor, 12 built-in MIT pictograms, readability linter, WCAG HTML and 2-column PDF exports, and Python 3.12+ CLI linter.
