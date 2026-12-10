# EasyReadStudio — Feature Ledger & Code Map

**Synced Version:** `0.3.0` (`2026-12-10`)

| Feature | Status | Version Added | Primary Code Location | 1-Line Summary |
| :--- | :--- | :--- | :--- | :--- |
| Two-Column Booklet Editor | Shipped | `0.1.0` | `Dev/src/features/editor/appUi.ts` | Add, reorder, edit, and preview pictogram + plain-text sections locally |
| Bilingual Side-by-Side Mode | Shipped | `0.3.0` | `Dev/src/features/editor/blockCardView.ts` | Paired primary & translated columns across editor, WCAG HTML, and PDF exports |
| Offline PWA Manifest & Worker | Shipped | `0.3.0` | `Dev/public/sw.js` | Cache-first offline install manifest and app-shell service worker |
| Open SVG Pictogram Catalog | Shipped | `0.1.0` | `Dev/src/features/pictograms/catalog.ts` | 12 built-in MIT vector symbols + automatic attribution footer |
| Safe Symbol Pack JSON Import | Shipped | `0.2.0` | `Dev/src/features/pictograms/packImport.ts` | Import CC-BY SVG symbol packs locally with strict script/event sanitization |
| Real-Time Easy-Read Linter | Shipped | `0.1.0` | `Dev/src/features/linter/rules.ts` | Flags >15-word sentences, jargon, passive voice, and missing alt text |
| Debounced `aria-live` Announcer | Shipped | `0.2.0` | `Dev/src/features/editor/ariaAnnouncer.ts` | Persistent status live region with debounced typing announcements |
| WCAG HTML & Embedded-PNG PDF Export | Shipped | `0.2.0` | `Dev/src/features/export/` | Offline semantic HTML and 2-col PDF with embedded PNG/JPG + wide margins |
| Cross-Platform Python CLI | Shipped | `0.1.0` | `Dev/cli/easyread_lint.py` | Zero-dependency Windows/Linux CLI linter for JSON and text drafts |
