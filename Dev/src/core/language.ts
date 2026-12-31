// @module: easyreadstudio.core.language
// @purpose: Resolves human language labels and BCP-47 tags into normalized BCP-47 codes for HTML lang attributes.
// @depends-on: none
// @exports: resolveBcp47Lang

const BCP47_RE = /^[a-z]{2,3}(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?$/i;
const HINT_RE = /[<(]\s*([a-z]{2,3}(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?)\s*[)>]/i;

const LANGUAGE_NAME_MAP: Readonly<Record<string, string>> = {
  amharic: "am",
  "american sign language": "ase",
  arabic: "ar",
  asl: "ase",
  bengali: "bn",
  burmese: "my",
  cantonese: "yue",
  chinese: "zh",
  dutch: "nl",
  english: "en",
  espanol: "es",
  farsi: "fa",
  filipino: "tl",
  francais: "fr",
  french: "fr",
  deutsch: "de",
  german: "de",
  "haitian creole": "ht",
  hindi: "hi",
  italian: "it",
  italiano: "it",
  japanese: "ja",
  khmer: "km",
  korean: "ko",
  kreyol: "ht",
  mandarin: "zh",
  nederlands: "nl",
  nepali: "ne",
  persian: "fa",
  polish: "pl",
  portugues: "pt",
  portuguese: "pt",
  punjabi: "pa",
  russian: "ru",
  somali: "so",
  spanish: "es",
  swahili: "sw",
  tagalog: "tl",
  turkce: "tr",
  turkish: "tr",
  ukrainian: "uk",
  urdu: "ur",
  vietnamese: "vi"
};

function normalizeBcp47(rawTag: string): string {
  const parts = rawTag.trim().split("-");
  return parts
    .map((part, idx) => {
      if (idx === 0) return part.toLowerCase();
      if (part.length === 4) return part[0]!.toUpperCase() + part.slice(1).toLowerCase();
      if (part.length === 2) return part.toUpperCase();
      return part;
    })
    .join("-");
}

function stripDiacritics(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function resolveBcp47Lang(rawLabel: string): string | null {
  const trimmed = rawLabel.trim();
  if (!trimmed) {
    return null;
  }

  if (BCP47_RE.test(trimmed)) {
    const normalized = normalizeBcp47(trimmed);
    const base = normalized.toLowerCase();
    if (LANGUAGE_NAME_MAP[base]) {
      return LANGUAGE_NAME_MAP[base]!;
    }
    return normalized;
  }

  const hintMatch = HINT_RE.exec(trimmed);
  if (hintMatch?.[1] && BCP47_RE.test(hintMatch[1])) {
    return normalizeBcp47(hintMatch[1]);
  }

  const baseName = stripDiacritics(trimmed.replace(/[<(].*?[)>]/g, "").replace(/\s+/g, " "));
  return LANGUAGE_NAME_MAP[baseName] ?? null;
}
