// @module: easyreadstudio.core.types
// @purpose: Core domain interfaces, block schemas, linter types, and export contracts.
// @depends-on: none
// @exports: GlossaryEntry, EasyReadBlock, EasyReadDocument, PictogramItem, LintFinding, DocumentLintReport, WcagCheckItem, WcagChecklistReport

export interface GlossaryEntry {
  id: string;
  term: string;
  plainDefinition: string;
}

export interface PictogramItem {
  id: string;
  label: string;
  category: string;
  svgMarkup: string;
  attribution: string;
  license: string;
  isCustom?: boolean;
}

export interface EasyReadBlock {
  id: string;
  heading: string;
  bodyText: string;
  secondaryHeading?: string;
  secondaryBodyText?: string;
  pictogramId: string;
  customImageDataUrl?: string;
  customAttribution?: string;
  altText: string;
}

export interface LayoutPreferences {
  highLegibilityFont: boolean;
  widePrintMargins: boolean;
  bilingualMode?: boolean;
  primaryLangLabel?: string;
  secondaryLangLabel?: string;
}

export interface EasyReadDocument {
  schemaVersion: number;
  title: string;
  subtitle: string;
  organization: string;
  updatedAtIso: string;
  layoutPrefs?: LayoutPreferences;
  glossary?: GlossaryEntry[];
  blocks: EasyReadBlock[];
}

export interface WcagCheckItem {
  id: string;
  criterion: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface WcagChecklistReport {
  passedCount: number;
  totalCount: number;
  readyForPublish: boolean;
  items: WcagCheckItem[];
}

export type LintSeverity = "info" | "warn";

export interface LintFinding {
  blockId: string;
  blockIndex: number;
  code: string;
  severity: LintSeverity;
  message: string;
  suggestion?: string;
}

export interface DocumentLintReport {
  totalBlocks: number;
  totalSentences: number;
  maxSentenceWords: number;
  averageSentenceWords: number;
  warningCount: number;
  readabilityScore: number;
  findings: LintFinding[];
}
