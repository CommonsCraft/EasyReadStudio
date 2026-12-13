// @module: easyreadstudio.core.storage
// @purpose: Local browser persistence, schema normalization, HTML escaping, and JSON import/export helpers.
// @depends-on: easyreadstudio.core.types
// @exports: STORAGE_KEY, escapeHtml, sanitizeDocument, loadDocumentFromStorage, saveDocumentToStorage

import type { EasyReadBlock, EasyReadDocument, GlossaryEntry } from "./types";

export const STORAGE_KEY = "commonscraft.easyreadstudio.doc.v1";

function normalizeGlossaryEntry(raw: unknown, fallbackIndex: number): GlossaryEntry | null {
  const obj = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const term = typeof obj["term"] === "string" ? obj["term"].trim().slice(0, 80) : "";
  const plainDefinition =
    typeof obj["plainDefinition"] === "string" ? obj["plainDefinition"].trim().slice(0, 300) : "";
  if (!term && !plainDefinition) {
    return null;
  }
  const id =
    typeof obj["id"] === "string" && obj["id"].trim()
      ? obj["id"].trim()
      : `gls-${fallbackIndex + 1}`;
  return { id, term, plainDefinition };
}

export function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeBlock(raw: unknown, fallbackIndex: number): EasyReadBlock {
  const obj = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const id =
    typeof obj["id"] === "string" && obj["id"].trim() ? obj["id"] : `blk-${fallbackIndex + 1}`;
  const heading = typeof obj["heading"] === "string" ? obj["heading"] : "";
  const bodyText = typeof obj["bodyText"] === "string" ? obj["bodyText"] : "";
  const pictogramId =
    typeof obj["pictogramId"] === "string" && obj["pictogramId"].trim()
      ? obj["pictogramId"]
      : "info-circle";
  const altText = typeof obj["altText"] === "string" ? obj["altText"] : "";

  const block: EasyReadBlock = {
    id,
    heading,
    bodyText,
    pictogramId,
    altText
  };

  if (typeof obj["secondaryHeading"] === "string" && obj["secondaryHeading"].trim()) {
    block.secondaryHeading = obj["secondaryHeading"];
  }
  if (typeof obj["secondaryBodyText"] === "string" && obj["secondaryBodyText"].trim()) {
    block.secondaryBodyText = obj["secondaryBodyText"];
  }
  if (
    typeof obj["customImageDataUrl"] === "string" &&
    obj["customImageDataUrl"].startsWith("data:image/")
  ) {
    block.customImageDataUrl = obj["customImageDataUrl"];
  }
  if (typeof obj["customAttribution"] === "string" && obj["customAttribution"].trim()) {
    block.customAttribution = obj["customAttribution"].trim();
  }

  return block;
}

export function sanitizeDocument(raw: unknown): EasyReadDocument {
  const obj = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const rawBlocks = Array.isArray(obj["blocks"]) ? obj["blocks"] : [];
  const blocks = rawBlocks.map((item, idx) => normalizeBlock(item, idx));
  const rawGlossary = Array.isArray(obj["glossary"]) ? obj["glossary"] : [];
  const glossary = rawGlossary
    .map((item, idx) => normalizeGlossaryEntry(item, idx))
    .filter((item): item is GlossaryEntry => item !== null);
  const rawPrefs =
    typeof obj["layoutPrefs"] === "object" && obj["layoutPrefs"] !== null
      ? (obj["layoutPrefs"] as Record<string, unknown>)
      : {};
  const primaryLangLabel =
    typeof rawPrefs["primaryLangLabel"] === "string" && rawPrefs["primaryLangLabel"].trim()
      ? rawPrefs["primaryLangLabel"].trim().slice(0, 40)
      : "English";
  const secondaryLangLabel =
    typeof rawPrefs["secondaryLangLabel"] === "string" && rawPrefs["secondaryLangLabel"].trim()
      ? rawPrefs["secondaryLangLabel"].trim().slice(0, 40)
      : "Spanish";

  return {
    schemaVersion: 1,
    title:
      typeof obj["title"] === "string" && obj["title"].trim()
        ? obj["title"]
        : "Untitled Easy-Read Guide",
    subtitle: typeof obj["subtitle"] === "string" ? obj["subtitle"] : "",
    organization: typeof obj["organization"] === "string" ? obj["organization"] : "",
    updatedAtIso:
      typeof obj["updatedAtIso"] === "string" && obj["updatedAtIso"].trim()
        ? obj["updatedAtIso"]
        : new Date().toISOString(),
    layoutPrefs: {
      highLegibilityFont: Boolean(rawPrefs["highLegibilityFont"]),
      widePrintMargins: Boolean(rawPrefs["widePrintMargins"]),
      bilingualMode: Boolean(rawPrefs["bilingualMode"]),
      primaryLangLabel,
      secondaryLangLabel
    },
    glossary,
    blocks
  };
}

export function loadDocumentFromStorage(storage: Storage | null): EasyReadDocument | null {
  if (!storage) {
    return null;
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return sanitizeDocument(parsed);
  } catch {
    return null;
  }
}

export function saveDocumentToStorage(storage: Storage | null, doc: EasyReadDocument): boolean {
  if (!storage) {
    return false;
  }

  try {
    const payload = JSON.stringify({
      ...doc,
      updatedAtIso: new Date().toISOString()
    });
    storage.setItem(STORAGE_KEY, payload);
    return true;
  } catch {
    return false;
  }
}
