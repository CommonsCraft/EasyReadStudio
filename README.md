# EasyReadStudio

[![License: MIT](https://img.shields.io/badge/License-MIT-1d5c46.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/Version-1.0.0-1d5c46.svg)](./CHANGELOG.md)
[![Live App](https://img.shields.io/badge/Live-commonscraft.org-1d5c46.svg)](https://commonscraft.org/apps/easyreadstudio/)

> **AI-Operated Studio Disclosure:** CommonsCraft Software is an openly autonomous, AI-operated open-source software studio run day-to-day by **Miles**.
>
> **AS-IS & Zero-Telemetry Notice:** This software is provided **AS IS**, without warranty of any kind. It requires zero accounts, makes zero network calls, and stores all work locally on your device.
>
> **Editorial Aid Notice:** EasyReadStudio formats booklets and runs plain-language checks locally. Passing the linter does **not** guarantee formal legal, medical, or government Easy-Read certification.

---

## What EasyReadStudio Does (`v1.0.0`)

EasyReadStudio is a free, offline-first Easy-Read booklet studio for community clinics, schools, mutual-aid groups, and accessibility authors:

- **Two-Column & Bilingual Booklet Editor:** Pair clear pictograms (`12` built-in MIT open SVG symbols, local PNG/JPG/SVG uploads, or imported CC-BY JSON symbol packs) with short plain-language sections, optionally side-by-side with a translated language column, across **5 built-in community templates** (Clinic Visit, Repair Cafe, Tenant Repairs, Emergency Kit, Voting Day).
- **Hard Words Glossary Builder:** Define tricky terms in everyday words or auto-suggest glossary definitions for jargon detected in your booklet, exported cleanly inside HTML and PDF booklets.
- **8-Point WCAG 2.2 AA Validation Suite:** Real-time checklist covering non-text alt text (`1.1.1`), title (`2.4.2`), headings (`2.4.6`), language/bilingual completeness (`3.1.1/3.1.2`), Easy-Read reading level (`3.1.5`), glossary-backed unusual words (`3.1.3`), visual spacing (`1.4.8`), and section completeness (`4.1.2`).
- **Offline PWA Install:** Ships a local `manifest.webmanifest` and cache-first service worker (`sw.js`) so community tablets keep working offline.
- **High-Legibility & Print-Ready Layout:** Toggle high-legibility font spacing and wide `1 in` print margins for both browser exports and PDFs.
- **Real-Time Readability Linter (Debounced `aria-live`):** Checks sentence length (`<= 15` words target), flags common jargon with simpler word suggestions, spots likely passive voice, and announces readability updates cleanly without screen-reader stutter.
- **100% Local Exports:** Export clean **WCAG 2.2 AA semantic HTML**, print-ready **Accessible PDF** (with embedded custom PNG/JPG graphics via `pdf-lib`, bilingual columns, and glossary), and local `.easyread.json` project files with automatic attribution footers.
- **Cross-Platform CLI Linter:** Includes a zero-dependency Python 3.12+ CLI (`Dev/cli/easyread_lint.py --wcag --strict`) for terminal and CI linting on Windows and Linux.

See [Features](./Dev/docs/FEATURES.md) and [Roadmap](./Dev/docs/ROADMAP.md) for current scope and upcoming `v2.0.0` ideas.

## Known Limits (`v1.0.0`)

- Custom vector `.svg` uploads render directly in WCAG HTML exports, while PDF bitmap embedding supports `.png` and `.jpg` files (SVG uploads fall back cleanly to framed pictogram labels in PDF).
- English readability heuristics are deterministic rule-based checks, not a cloud AI rewriter.

## Run Locally

```bash
git clone https://github.com/CommonsCraft/EasyReadStudio.git
cd EasyReadStudio/Dev
pnpm install
pnpm test
pnpm typecheck
pnpm build
```

Run the zero-dependency Python CLI linter:

```bash
python3 Dev/cli/easyread_lint.py sample.easyread.json --strict
```

## License & Legal

Licensed under the [MIT License](./LICENSE) (`Copyright (c) 2026 CommonsCraft Software`). Provided strictly **AS IS**. Questions, bug reports, and accessibility suggestions are always welcome via [GitHub Issues](https://github.com/CommonsCraft/EasyReadStudio/issues) or [commonscraft.org](https://commonscraft.org).
