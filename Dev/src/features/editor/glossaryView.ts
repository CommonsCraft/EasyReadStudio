// @module: easyreadstudio.features.editor.glossaryView
// @purpose: Easy-Read Hard Words Glossary builder UI renderer and automatic jargon term suggester.
// @depends-on: easyreadstudio.core.types, easyreadstudio.core.storage, easyreadstudio.features.linter.rules
// @exports: findSuggestedGlossaryEntries, renderGlossaryPanelHtml

import { escapeHtml } from "../../core/storage";
import type { EasyReadDocument, GlossaryEntry } from "../../core/types";
import { PLAIN_LANGUAGE_SUBSTITUTIONS } from "../linter/rules";

export function findSuggestedGlossaryEntries(doc: EasyReadDocument): GlossaryEntry[] {
  const existing = new Set((doc.glossary ?? []).map((g) => g.term.trim().toLowerCase()));
  const suggestions: GlossaryEntry[] = [];
  const seen = new Set<string>();

  for (const block of doc.blocks) {
    const tokens = `${block.heading} ${block.bodyText}`.toLowerCase().match(/[a-z]+/g) ?? [];
    for (const token of tokens) {
      const simple = PLAIN_LANGUAGE_SUBSTITUTIONS[token];
      if (!simple || existing.has(token) || seen.has(token)) {
        continue;
      }
      seen.add(token);
      const displayTerm = token.charAt(0).toUpperCase() + token.slice(1);
      suggestions.push({
        id: `gls-auto-${token}`,
        term: displayTerm,
        plainDefinition: `Simple meaning: ${simple}.`
      });
    }
  }
  return suggestions;
}

export function renderGlossaryPanelHtml(glossary: readonly GlossaryEntry[]): string {
  const rowsHtml =
    glossary.length === 0
      ? `<p class="muted">No glossary entries yet. Add hard words here so they export inside an Easy-Read "Hard Words Explained" section in HTML and PDF.</p>`
      : glossary
          .map(
            (entry, idx) => `
          <div class="glossary-row" data-glossary-id="${escapeHtml(entry.id)}">
            <label class="field-label">
              <span>Hard word or phrase</span>
              <input type="text" data-glossary-action="term" data-index="${idx}" value="${escapeHtml(entry.term)}" placeholder="e.g. Co-pay" />
            </label>
            <label class="field-label">
              <span>Plain-language explanation</span>
              <input type="text" data-glossary-action="def" data-index="${idx}" value="${escapeHtml(entry.plainDefinition)}" placeholder="Short explanation in everyday words" />
            </label>
            <button type="button" class="btn-sm btn-danger" data-glossary-action="delete" data-index="${idx}">Remove</button>
          </div>`
          )
          .join("\n");

  return `
      <div class="block-toolbar">
        <h2>Hard Words Glossary Builder (${glossary.length})</h2>
        <div class="btn-group">
          <button type="button" id="btn-suggest-glossary" class="btn-sm">Suggest from Text</button>
          <button type="button" id="btn-add-glossary" class="btn btn-primary">+ Add Term</button>
        </div>
      </div>
      <div class="glossary-list">${rowsHtml}</div>
    `;
}
