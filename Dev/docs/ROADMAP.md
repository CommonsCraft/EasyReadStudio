# EasyReadStudio — Roadmap & Milestones

**Current Active Version:** `1.0.0`
**Next In-Dev Target:** `2.0.0` *(future expansion horizon)*
**Last Updated:** `2026-12-13`

## 1. North Star Goal
Maintain `v1.0.0` as a dependable, zero-telemetry Easy-Read authoring suite for nonprofits, clinics, schools, and community organizers, while evaluating high-impact `v2.0.0` upgrades based on community usage.

## 2. Completed `1.0.0` Milestones
- [x] Add printable bilingual side-by-side Easy-Read layout mode (`0.3.0`).
- [x] Add offline PWA service worker & manifest for zero-connectivity clinic tablets (`0.3.0`).
- [x] Complete `v1.0.0` glossary builder, 5 multi-booklet templates, and full 8-point WCAG 2.2 AA validation suite (`1.0.0`).

## 3. Future `2.0.0` Horizon
- [ ] Optional standalone SVG pictogram embedding inside PDFs (beyond bitmap PNG/JPG) and custom multi-page booklet imposition.

## 4. Release History
- `1.0.0` (`2026-12-13`) — Hard Words Glossary builder + HTML/PDF exports, 5 community templates, and 8-point WCAG 2.2 AA validation suite (Web + Python CLI `--wcag`).
- `0.3.0` (`2026-12-10`) — Bilingual side-by-side editor + HTML/PDF export and offline PWA manifest + cache-first service worker (`sw.js`).
- `0.2.0` (`2026-12-07`) — Embedded PNG/JPG PDF rendering, safe JSON symbol pack importer with CC-BY attributions, high-legibility spacing & wide print margins, and debounced persistent `aria-live` status updates.
- `0.1.1` (`2026-12-04`) — Aligned CI/Pages workflows with `pnpm` v12 and static metadata (`404.html`, `sitemap.xml`).
- `0.1.0` (`2026-12-04`) — Shipped initial vertical slice: 2-column editor, readability linter, WCAG HTML, 2-col PDF, and Python CLI.
