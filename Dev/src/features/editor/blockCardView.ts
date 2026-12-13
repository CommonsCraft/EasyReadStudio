// @module: easyreadstudio.features.editor.blockCardView
// @purpose: Renders individual Easy-Read section cards with optional bilingual columns, pictogram picker, upload, and lint badges.
// @depends-on: easyreadstudio.core.types, easyreadstudio.core.storage
// @exports: BilingualCardOptions, renderBlockFindingsHtml, renderBlockCard

import { escapeHtml } from "../../core/storage";
import type { DocumentLintReport, EasyReadBlock, PictogramItem } from "../../core/types";

export interface BilingualCardOptions {
  enabled: boolean;
  primaryLabel: string;
  secondaryLabel: string;
}

export function renderBlockFindingsHtml(blockId: string, report: DocumentLintReport): string {
  const blockFindings = report.findings.filter((f) => f.blockId === blockId);
  if (blockFindings.length === 0) {
    return `<p class="lint-ok">Plain-language checks passed for this section.</p>`;
  }
  return `<ul class="lint-list">
            ${blockFindings
              .map(
                (f) =>
                  `<li class="lint-${f.severity}"><strong>${escapeHtml(f.code)}:</strong> ${escapeHtml(f.message)} ${f.suggestion ? `<em>${escapeHtml(f.suggestion)}</em>` : ""}</li>`
              )
              .join("\n            ")}
          </ul>`;
}

export function renderBlockCard(
  block: EasyReadBlock,
  index: number,
  totalBlocks: number,
  report: DocumentLintReport,
  pictograms: readonly PictogramItem[],
  resolvePic: (id: string) => PictogramItem,
  bilingual?: BilingualCardOptions
): string {
  const pic = resolvePic(block.pictogramId);
  const optionsHtml = pictograms
    .map((item) => {
      const selected = item.id === block.pictogramId ? " selected" : "";
      return `<option value="${escapeHtml(item.id)}"${selected}>${escapeHtml(item.label)} (${escapeHtml(item.category)})</option>`;
    })
    .join("\n              ");

  const previewHtml = block.customImageDataUrl
    ? `<img src="${escapeHtml(block.customImageDataUrl)}" alt="${escapeHtml(block.altText || pic.label)}" />`
    : pic.svgMarkup;

  const findingsHtml = `<div class="block-findings" data-findings-for="${escapeHtml(block.id)}">${renderBlockFindingsHtml(block.id, report)}</div>`;

  const primaryInputsHtml = `
          <div class="lang-col">
            ${bilingual?.enabled ? `<p class="lang-col-label">${escapeHtml(bilingual.primaryLabel)}</p>` : ""}
            <label class="field-label">
              <span>Section heading</span>
              <input type="text" data-action="heading" data-index="${index}" value="${escapeHtml(block.heading)}" placeholder="Short clear heading" />
            </label>
            <label class="field-label">
              <span>Plain-language sentences (aim for 15 words or fewer each)</span>
              <textarea rows="4" data-action="body" data-index="${index}" placeholder="One idea per sentence.">${escapeHtml(block.bodyText)}</textarea>
            </label>
          </div>`;

  const secondaryInputsHtml = bilingual?.enabled
    ? `
          <div class="lang-col">
            <p class="lang-col-label">${escapeHtml(bilingual.secondaryLabel)}</p>
            <label class="field-label">
              <span>Translated heading (${escapeHtml(bilingual.secondaryLabel)})</span>
              <input type="text" data-action="sec-heading" data-index="${index}" value="${escapeHtml(block.secondaryHeading ?? "")}" placeholder="Short clear heading (${escapeHtml(bilingual.secondaryLabel)})" />
            </label>
            <label class="field-label">
              <span>Translated sentences (${escapeHtml(bilingual.secondaryLabel)})</span>
              <textarea rows="4" data-action="sec-body" data-index="${index}" placeholder="Matching plain sentences in ${escapeHtml(bilingual.secondaryLabel)}.">${escapeHtml(block.secondaryBodyText ?? "")}</textarea>
            </label>
          </div>`
    : "";

  const textColumnsHtml = bilingual?.enabled
    ? `<div class="bilingual-grid">${primaryInputsHtml}${secondaryInputsHtml}</div>`
    : primaryInputsHtml;

  return `
      <article class="block-card" data-block-id="${escapeHtml(block.id)}">
        <div class="block-pic-lane">
          <div class="pic-frame" aria-hidden="true">${previewHtml}</div>
          <label class="field-label">
            <span>Pictogram</span>
            <select data-action="pictogram" data-index="${index}">
              ${optionsHtml}
            </select>
          </label>
          <label class="field-label">
            <span>Custom SVG/PNG/JPG (local)</span>
            <input type="file" accept="image/png,image/svg+xml,image/jpeg" data-action="upload-pic" data-index="${index}" />
          </label>
          <label class="field-label">
            <span>Alt text (screen readers)</span>
            <input type="text" data-action="alt" data-index="${index}" value="${escapeHtml(block.altText)}" placeholder="Describe the symbol" />
          </label>
        </div>
        <div class="block-text-lane">
          <div class="block-toolbar">
            <span class="badge">Section ${index + 1}</span>
            <div class="btn-group">
              <button type="button" class="btn-sm" data-action="move-up" data-index="${index}" ${index === 0 ? "disabled" : ""}>Up</button>
              <button type="button" class="btn-sm" data-action="move-down" data-index="${index}" ${index === totalBlocks - 1 ? "disabled" : ""}>Down</button>
              <button type="button" class="btn-sm btn-danger" data-action="delete" data-index="${index}" ${totalBlocks <= 1 ? "disabled" : ""}>Remove</button>
            </div>
          </div>
          ${textColumnsHtml}
          ${findingsHtml}
        </div>
      </article>
    `;
}
