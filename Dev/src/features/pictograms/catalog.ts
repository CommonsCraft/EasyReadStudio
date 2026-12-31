// @module: easyreadstudio.features.pictograms.catalog
// @purpose: Built-in MIT-licensed accessible SVG pictogram library and attribution builder.
// @depends-on: easyreadstudio.core.types
// @exports: BUILTIN_PICTOGRAMS, getPictogramById, collectAttributions

import type { EasyReadBlock, PictogramItem } from "../../core/types";

const BASE_ATTR = "CommonsCraft Open Pictograms";

export const BUILTIN_PICTOGRAMS: readonly PictogramItem[] = [
  {
    id: "info-circle",
    label: "Information",
    category: "General",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="#e6f4ef" stroke="#1d5c46" stroke-width="4"/><circle cx="32" cy="21" r="3.5" fill="#1d5c46"/><rect x="29" y="28" width="6" height="18" rx="3" fill="#1d5c46"/></svg>'
  },
  {
    id: "calendar-day",
    label: "Date & Time",
    category: "Schedule",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="14" width="44" height="40" rx="6" fill="#fff" stroke="#1d5c46" stroke-width="4"/><path d="M10 26h44" stroke="#1d5c46" stroke-width="4"/><rect x="18" y="8" width="6" height="10" rx="2" fill="#1d5c46"/><rect x="40" y="8" width="6" height="10" rx="2" fill="#1d5c46"/><circle cx="24" cy="38" r="4" fill="#1d5c46"/><rect x="33" y="35" width="12" height="6" rx="2" fill="#1d5c46"/></svg>'
  },
  {
    id: "clinic-cross",
    label: "Health & Clinic",
    category: "Health",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="10" width="44" height="44" rx="10" fill="#fdecec" stroke="#a62626" stroke-width="4"/><rect x="28" y="18" width="8" height="28" rx="2" fill="#a62626"/><rect x="18" y="28" width="28" height="8" rx="2" fill="#a62626"/></svg>'
  },
  {
    id: "home-door",
    label: "Home & Place",
    category: "Places",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 30L32 12l22 18v22H10z" fill="#eef5f0" stroke="#1d5c46" stroke-width="4" stroke-linejoin="round"/><rect x="26" y="34" width="12" height="18" fill="#1d5c46"/></svg>'
  },
  {
    id: "people-help",
    label: "Ask for Help",
    category: "People",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="22" cy="22" r="7" fill="#1d5c46"/><circle cx="42" cy="22" r="7" fill="#3b7a62"/><path d="M10 48c0-8 6-13 12-13s12 5 12 13" fill="#1d5c46"/><path d="M32 48c0-8 5-13 10-13s12 5 12 13" fill="#3b7a62"/></svg>'
  },
  {
    id: "check-step",
    label: "Step Done",
    category: "Actions",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="24" fill="#e6f4ef" stroke="#1d5c46" stroke-width="4"/><path d="M21 33l7 7 15-16" fill="none" stroke="#1d5c46" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  },
  {
    id: "warning-sign",
    label: "Important Notice",
    category: "Safety",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 10L56 52H8z" fill="#fff7dc" stroke="#8a5a00" stroke-width="4" stroke-linejoin="round"/><rect x="29.5" y="25" width="5" height="14" rx="2" fill="#8a5a00"/><circle cx="32" cy="44" r="3" fill="#8a5a00"/></svg>'
  },
  {
    id: "document-page",
    label: "Form & Paper",
    category: "Civic",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="10" width="36" height="44" rx="4" fill="#fff" stroke="#1d5c46" stroke-width="4"/><path d="M22 24h20M22 34h20M22 44h12" stroke="#1d5c46" stroke-width="4" stroke-linecap="round"/></svg>'
  },
  {
    id: "phone-call",
    label: "Phone & Contact",
    category: "Communication",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="19" y="8" width="26" height="48" rx="6" fill="#eef5f0" stroke="#1d5c46" stroke-width="4"/><circle cx="32" cy="48" r="3" fill="#1d5c46"/><rect x="25" y="16" width="14" height="24" rx="2" fill="#fff" stroke="#1d5c46" stroke-width="2.5"/></svg>'
  },
  {
    id: "tools-repair",
    label: "Tools & Fix",
    category: "Community",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 14a10 10 0 0 0 10 13l17 17-5 5-17-17A10 10 0 0 0 12 22l6 4 4-4z" fill="#eef5f0" stroke="#1d5c46" stroke-width="3.5" stroke-linejoin="round"/></svg>'
  },
  {
    id: "bus-transit",
    label: "Bus & Travel",
    category: "Places",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="14" width="40" height="32" rx="6" fill="#eef5f0" stroke="#1d5c46" stroke-width="4"/><rect x="18" y="20" width="28" height="12" fill="#fff" stroke="#1d5c46" stroke-width="3"/><circle cx="22" cy="50" r="4" fill="#1d5c46"/><circle cx="42" cy="50" r="4" fill="#1d5c46"/></svg>'
  },
  {
    id: "money-free",
    label: "Free / Zero Cost",
    category: "Civic",
    attribution: BASE_ATTR,
    license: "MIT",
    svgMarkup:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="24" fill="#e6f4ef" stroke="#1d5c46" stroke-width="4"/><text x="32" y="40" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#1d5c46">$0</text></svg>'
  }
];

export function getPictogramById(id: string, extra: readonly PictogramItem[] = []): PictogramItem {
  const fromExtra = extra.find((item) => item.id === id);
  if (fromExtra) {
    return fromExtra;
  }
  const found = BUILTIN_PICTOGRAMS.find((item) => item.id === id);
  return found ?? BUILTIN_PICTOGRAMS[0]!;
}

export function collectAttributions(
  blocks: readonly EasyReadBlock[],
  extra: readonly PictogramItem[] = []
): string[] {
  const seen = new Set<string>();
  for (const block of blocks) {
    if (block.customImageDataUrl) {
      seen.add(block.customAttribution?.trim() || "Custom user-supplied image");
    } else {
      const pic = getPictogramById(block.pictogramId, extra);
      const attr = pic.attribution.trim();
      const suffix = `(${pic.license.trim()})`;
      const hasLicense = attr.toLowerCase().includes(suffix.toLowerCase());
      seen.add(hasLicense ? attr : `${attr} ${suffix}`);
    }
  }
  return Array.from(seen);
}
