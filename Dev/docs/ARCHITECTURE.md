# EasyReadStudio — System Architecture

- **Composition Root:** `Dev/src/main.ts` wires storage, templates, pictograms, linter, and exporters into `mountEasyReadStudio` via dependency-inverted `AppPorts`.
- **Core Layer (`Dev/src/core/`):** Domain schemas (`types.ts`) and local storage + HTML escaping (`storage.ts`).
- **Isolated Feature Slices (`Dev/src/features/`):** `editor/`, `linter/`, `pictograms/`, and `export/` have zero cross-feature imports.
- **CLI Layer (`Dev/cli/`):** Zero-dependency Python 3.12+ module mirroring the browser linter rules.
