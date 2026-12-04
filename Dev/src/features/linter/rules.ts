// @module: easyreadstudio.features.linter.rules
// @purpose: Deterministic plain-language Easy-Read readability linter and scoring rules.
// @depends-on: easyreadstudio.core.types
// @exports: PLAIN_LANGUAGE_SUBSTITUTIONS, splitSentences, countWords, lintDocument

import type {
  DocumentLintReport,
  EasyReadBlock,
  EasyReadDocument,
  LintFinding
} from "../../core/types";

export const PLAIN_LANGUAGE_SUBSTITUTIONS: Readonly<Record<string, string>> = {
  utilize: "use",
  subsequently: "then",
  commence: "start",
  approximately: "about",
  pursuant: "under",
  notify: "tell",
  assistance: "help",
  sufficient: "enough",
  terminate: "end",
  facilitate: "help",
  requirements: "rules",
  prioritize: "put first",
  immediately: "right away",
  endeavor: "try",
  accompany: "go with",
  medication: "medicine",
  obtain: "get",
  reside: "live",
  inquire: "ask"
};

const PASSIVE_RE = /\b(?:is|are|was|were|be|been|being)\s+[a-z]+(?:ed|en)\b/i;

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function countWords(sentence: string): number {
  const words = sentence
    .trim()
    .split(/\s+/)
    .filter((w) => w.replaceAll(/[^a-zA-Z0-9'-]/g, "").length > 0);
  return words.length;
}

function lintSingleBlock(
  block: EasyReadBlock,
  blockIndex: number
): {
  findings: LintFinding[];
  sentenceWordCounts: number[];
} {
  const findings: LintFinding[] = [];
  const sentenceWordCounts: number[] = [];

  if (!block.altText.trim()) {
    findings.push({
      blockId: block.id,
      blockIndex,
      code: "ALT-MISSING",
      severity: "warn",
      message: `Block ${blockIndex + 1} is missing pictogram alt text.`,
      suggestion: "Add a short visual description so screen readers can announce the symbol."
    });
  }

  const sentences = splitSentences(block.bodyText);
  if (sentences.length === 0) {
    findings.push({
      blockId: block.id,
      blockIndex,
      code: "EMPTY-BODY",
      severity: "warn",
      message: `Block ${blockIndex + 1} has no body text yet.`,
      suggestion: "Write one or two short, active sentences."
    });
  }

  for (const sentence of sentences) {
    const words = countWords(sentence);
    sentenceWordCounts.push(words);

    if (words > 15) {
      findings.push({
        blockId: block.id,
        blockIndex,
        code: "LONG-SENTENCE",
        severity: "warn",
        message: `Block ${blockIndex + 1} has a ${words}-word sentence (Easy-Read target is 15 words or fewer).`,
        suggestion: "Split this sentence into two shorter sentences with one idea each."
      });
    }

    const loweredWords = sentence.toLowerCase().match(/[a-z]+/g) ?? [];
    for (const token of loweredWords) {
      const replacement = PLAIN_LANGUAGE_SUBSTITUTIONS[token];
      if (replacement) {
        findings.push({
          blockId: block.id,
          blockIndex,
          code: "JARGON-WORD",
          severity: "info",
          message: `Block ${blockIndex + 1} uses "${token}".`,
          suggestion: `Consider simpler phrasing like "${replacement}".`
        });
      }
    }

    if (PASSIVE_RE.test(sentence)) {
      findings.push({
        blockId: block.id,
        blockIndex,
        code: "PASSIVE-VOICE",
        severity: "info",
        message: `Block ${blockIndex + 1} may use passive voice: "${sentence.slice(0, 60)}"`,
        suggestion: "Put the person or thing doing the action at the start of the sentence."
      });
    }
  }

  return { findings, sentenceWordCounts };
}

export function lintDocument(doc: EasyReadDocument): DocumentLintReport {
  const allFindings: LintFinding[] = [];
  const allWordCounts: number[] = [];

  doc.blocks.forEach((block, index) => {
    const result = lintSingleBlock(block, index);
    allFindings.push(...result.findings);
    allWordCounts.push(...result.sentenceWordCounts);
  });

  const totalSentences = allWordCounts.length;
  const maxSentenceWords = totalSentences > 0 ? Math.max(...allWordCounts) : 0;
  const sumWords = allWordCounts.reduce((acc, n) => acc + n, 0);
  const averageSentenceWords =
    totalSentences > 0 ? Number((sumWords / totalSentences).toFixed(1)) : 0;
  const warningCount = allFindings.filter((f) => f.severity === "warn").length;
  const infoCount = allFindings.filter((f) => f.severity === "info").length;

  const rawScore = 100 - warningCount * 12 - infoCount * 4;
  const readabilityScore = doc.blocks.length === 0 ? 0 : Math.max(10, Math.min(100, rawScore));

  return {
    totalBlocks: doc.blocks.length,
    totalSentences,
    maxSentenceWords,
    averageSentenceWords,
    warningCount,
    readabilityScore,
    findings: allFindings
  };
}
