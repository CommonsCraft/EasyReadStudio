# EasyReadStudio — Interfaces & Schemas

## `.easyread.json` Document Schema (`schemaVersion: 1`)
- `schemaVersion`: integer (`1`)
- `title`, `subtitle`, `organization`, `updatedAtIso`: strings
- `blocks`: array of `{ id, heading, bodyText, pictogramId, altText, customImageDataUrl?, customAttribution? }`

## CLI Interface (`Dev/cli/easyread_lint.py`)
`python3 Dev/cli/easyread_lint.py <input.json|txt|md> [--json] [--strict]`
