# EasyReadStudio — Feature Ledger & Code Map

**Synced Version:** `1.0.0` (`2026-12-13`)

| Feature | Status | Version Added | Primary Code Location | 1-Line Summary |
| :--- | :--- | :--- | :--- | :--- |
| Two-Column Booklet Editor | Shipped | `0.1.0` | `Dev/src/features/editor/appUi.ts` | Add, reorder, edit, and preview pictogram + plain-text sections locally |
| 5 Starter Community Templates | Shipped | `1.0.0` | `Dev/src/features/editor/templates.ts` | Clinic, Repair, Tenant Rights, Emergency Kit, and Voting Day booklets |
| Hard Words Glossary Builder | Shipped | `1.0.0` | `Dev/src/features/editor/glossaryView.ts` | Add, suggest, and export plain-language Hard Words glossaries in HTML/PDF |
| 8-Point WCAG 2.2 AA Validation | Shipped | `1.0.0` | `Dev/src/features/linter/wcagChecklist.ts` | Deterministic checklist covering `1.1.1`, `2.4.2`, `2.4.6`, `3.1.1–3.1.5`, `1.4.8`, `4.1.2` |
| Bilingual Side-by-Side Mode | Shipped | `0.3.0` | `Dev/src/features/editor/blockCardView.ts` | Paired primary & translated columns across editor, WCAG HTML, and PDF exports |
| Offline PWA Manifest & Worker | Shipped | `0.3.0` | `Dev/public/sw.js` | Cache-first offline install manifest and app-shell service worker |
| Open SVG Pictogram Catalog | Shipped | `0.1.0` | `Dev/src/features/pictograms/catalog.ts` | 12 built-in MIT vector symbols + automatic attribution footer |
| Safe Symbol Pack JSON Import | Shipped | `0.2.0` | `Dev/src/features/pictograms/packImport.ts` | Import CC-BY SVG symbol packs locally with strict script/event sanitization |
| Real-Time Easy-Read Linter | Shipped | `0.1.0` | `Dev/src/features/linter/rules.ts` | Flags >15-word sentences, jargon, passive voice, and missing alt text |
| Debounced `aria-live` Announcer | Shipped | `0.2.0` | `Dev/src/features/editor/ariaAnnouncer.ts` | Persistent status live region with debounced typing announcements |
| WCAG HTML & Embedded-PNG PDF Export | Shipped | `0.2.0` | `Dev/src/features/export/` | Offline semantic HTML and 2-col PDF with embedded PNG/JPG + wide margins |
| Cross-Platform Python CLI (`--wcag`) | Shipped | `0.1.0` | `Dev/cli/easyread_lint.py` | Zero-dependency Windows/Linux CLI linter and WCAG checklist runner |
