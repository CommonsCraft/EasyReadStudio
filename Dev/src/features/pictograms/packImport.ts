// @module: easyreadstudio.features.pictograms.packImport
// @purpose: Safe local OpenMoji / ARASAAC / custom SVG pictogram pack JSON importer with XSS sanitization.
// @depends-on: easyreadstudio.core.types
// @exports: parsePictogramPackJson

import type { PictogramItem } from "../../core/types";

const UNSAFE_SVG_RE =
  /<\s*script\b|javascript:|on[a-z]+\s*=|<\s*foreignObject\b|<\s*iframe\b|<\s*object\b|<\s*embed\b/i;

function isSafeSvg(markup: string): boolean {
  const trimmed = markup.trim();
  if (!trimmed.toLowerCase().startsWith("<svg") || !trimmed.toLowerCase().includes("</svg>")) {
    return false;
  }
  return !UNSAFE_SVG_RE.test(trimmed);
}

export function parsePictogramPackJson(raw: string): PictogramItem[] {
  const parsed: unknown = JSON.parse(raw);
  const obj =
    typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : null;
  if (!obj || !Array.isArray(obj["items"])) {
    throw new Error("Pack JSON must be an object with an items array.");
  }

  const defaultAttribution =
    typeof obj["attribution"] === "string" && obj["attribution"].trim()
      ? obj["attribution"].trim()
      : typeof obj["packName"] === "string" && obj["packName"].trim()
        ? obj["packName"].trim()
        : "Imported Symbol Pack";
  const defaultLicense =
    typeof obj["license"] === "string" && obj["license"].trim()
      ? obj["license"].trim()
      : "CC-BY-4.0";

  const items: PictogramItem[] = [];
  for (const [idx, entry] of obj["items"].entries()) {
    const rec =
      typeof entry === "object" && entry !== null ? (entry as Record<string, unknown>) : null;
    if (!rec) {
      throw new Error(`Pack item ${idx + 1} is not an object.`);
    }
    const id = typeof rec["id"] === "string" ? rec["id"].trim() : "";
    const label = typeof rec["label"] === "string" ? rec["label"].trim() : "";
    const svgMarkup = typeof rec["svgMarkup"] === "string" ? rec["svgMarkup"].trim() : "";
    if (!id || !label) {
      throw new Error(`Pack item ${idx + 1} requires non-empty id and label.`);
    }
    if (!isSafeSvg(svgMarkup)) {
      throw new Error(`Pack item "${id}" contains invalid or disallowed SVG markup.`);
    }
    const category =
      typeof rec["category"] === "string" && rec["category"].trim()
        ? rec["category"].trim()
        : "Imported";
    const attribution =
      typeof rec["attribution"] === "string" && rec["attribution"].trim()
        ? rec["attribution"].trim()
        : defaultAttribution;
    const license =
      typeof rec["license"] === "string" && rec["license"].trim()
        ? rec["license"].trim()
        : defaultLicense;

    items.push({ id, label, category, svgMarkup, attribution, license });
  }

  if (items.length === 0) {
    throw new Error("Symbol pack items array cannot be empty.");
  }
  return items;
}
