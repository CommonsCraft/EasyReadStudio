// @module: easyreadstudio.features.export.htmlExport
// @purpose: Accessible WCAG 2.2 AA semantic HTML booklet exporter with BCP-47 lang tags and optional bilingual columns.
// @depends-on: easyreadstudio.core.language, easyreadstudio.core.types, easyreadstudio.core.storage
// @exports: ExportPictogramLookup, buildAccessibleHtmlDocument

import { resolveBcp47Lang } from "../../core/language";
import { escapeHtml } from "../../core/storage";
import type { EasyReadBlock, EasyReadDocument, PictogramItem } from "../../core/types";

export interface ExportPictogramLookup {
  resolvePictogram: (block: EasyReadBlock) => PictogramItem;
  collectAttributions: (blocks: readonly EasyReadBlock[]) => string[];
}

function renderParagraphs(rawText: string): string {
  const paragraphs = rawText
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join("\n          ");
  return paragraphs || "<p>(No text provided.)</p>";
}

function renderBlockHtml(
  block: EasyReadBlock,
  index: number,
  pic: PictogramItem,
  bilingual: {
    enabled: boolean;
    primaryLabel: string;
    secondaryLabel: string;
    secondaryLangCode: string | null;
  }
): string {
  const safeAlt = escapeHtml(block.altText.trim() || pic.label);
  const safeHeading = escapeHtml(block.heading.trim() || `Section ${index + 1}`);
  const primaryParas = renderParagraphs(block.bodyText);

  const visualHtml = block.customImageDataUrl
    ? `<img src="${escapeHtml(block.customImageDataUrl)}" alt="${safeAlt}" />`
    : `<div class="svg-wrap" role="img" aria-label="${safeAlt}">${pic.svgMarkup}</div>`;

  if (bilingual.enabled) {
    const secHeading = escapeHtml(
      block.secondaryHeading?.trim() || `${bilingual.secondaryLabel} ${index + 1}`
    );
    const secParas = renderParagraphs(block.secondaryBodyText ?? "");
    const secLangAttr = bilingual.secondaryLangCode
      ? ` lang="${escapeHtml(bilingual.secondaryLangCode)}"`
      : "";
    return [
      `      <article class="er-row er-bilingual" aria-labelledby="sec-${index + 1}">`,
      `        <figure class="er-pic">`,
      `          ${visualHtml}`,
      `          <figcaption class="sr-only">${safeAlt}</figcaption>`,
      `        </figure>`,
      `        <div class="er-copy">`,
      `          <p class="lang-tag">${escapeHtml(bilingual.primaryLabel)}</p>`,
      `          <h2 id="sec-${index + 1}">${safeHeading}</h2>`,
      `          ${primaryParas}`,
      `        </div>`,
      `        <div class="er-copy er-copy-secondary"${secLangAttr}>`,
      `          <p class="lang-tag">${escapeHtml(bilingual.secondaryLabel)}</p>`,
      `          <h2>${secHeading}</h2>`,
      `          ${secParas}`,
      `        </div>`,
      `      </article>`
    ].join("\n");
  }

  return [
    `      <article class="er-row" aria-labelledby="sec-${index + 1}">`,
    `        <figure class="er-pic">`,
    `          ${visualHtml}`,
    `          <figcaption class="sr-only">${safeAlt}</figcaption>`,
    `        </figure>`,
    `        <div class="er-copy">`,
    `          <h2 id="sec-${index + 1}">${safeHeading}</h2>`,
    `          ${primaryParas}`,
    `        </div>`,
    `      </article>`
  ].join("\n");
}

export function buildAccessibleHtmlDocument(
  doc: EasyReadDocument,
  lookup: ExportPictogramLookup
): string {
  const title = escapeHtml(doc.title);
  const subtitle = escapeHtml(doc.subtitle);
  const org = escapeHtml(doc.organization);
  const primaryLabel = doc.layoutPrefs?.primaryLangLabel?.trim() || "English";
  const secondaryLabel = doc.layoutPrefs?.secondaryLangLabel?.trim() || "Spanish";
  const primaryLangCode = resolveBcp47Lang(primaryLabel) ?? "en";
  const secondaryLangCode = resolveBcp47Lang(secondaryLabel);
  const bilingual = {
    enabled: Boolean(doc.layoutPrefs?.bilingualMode),
    primaryLabel,
    secondaryLabel,
    secondaryLangCode
  };
  const glossaryItems = (doc.glossary ?? []).filter(
    (g) => g.term.trim().length > 0 && g.plainDefinition.trim().length > 0
  );
  const glossaryHtml =
    glossaryItems.length === 0
      ? ""
      : `
      <section class="er-glossary" aria-labelledby="glossary-heading">
        <h2 id="glossary-heading">Hard Words Explained (Glossary)</h2>
        <dl class="glossary-dl">
          ${glossaryItems
            .map(
              (item) =>
                `<div class="glossary-item"><dt>${escapeHtml(item.term)}</dt><dd>${escapeHtml(item.plainDefinition)}</dd></div>`
            )
            .join("\n          ")}
        </dl>
      </section>`;
  const rows = doc.blocks
    .map((block, index) => renderBlockHtml(block, index, lookup.resolvePictogram(block), bilingual))
    .join("\n");
  const attributions = lookup
    .collectAttributions(doc.blocks)
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("\n          ");
  const legibilityCss = doc.layoutPrefs?.highLegibilityFont
    ? 'body { font-family: "Atkinson Hyperlegible", Verdana, Tahoma, system-ui, sans-serif; letter-spacing: 0.04em; word-spacing: 0.14em; line-height: 1.85; }'
    : "";
  const marginCss = doc.layoutPrefs?.widePrintMargins
    ? "@page { margin: 1in; } main { padding: 2.5rem 2.25rem; }"
    : "";

  return `<!doctype html>
<html lang="${escapeHtml(primaryLangCode)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title} — Easy-Read Guide</title>
    <style>
      :root { color-scheme: light; }
      body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.7; font-size: 18px; color: #111815; background: #ffffff; }
      .skip-link { position: absolute; left: -9999px; }
      .skip-link:focus { position: static; display: inline-block; padding: 0.5rem 1rem; background: #1d5c46; color: #fff; }

      main { max-width: ${bilingual.enabled ? "1040px" : "880px"}; margin: 0 auto; padding: 2rem 1.25rem; }
      header { border-bottom: 3px solid #1d5c46; padding-bottom: 1rem; margin-bottom: 1.5rem; }
      h1 { margin: 0 0 0.35rem; font-size: 2rem; }
      .meta { margin: 0; color: #36453d; font-size: 1rem; }

      .er-row { display: grid; grid-template-columns: 160px 1fr; gap: 1.5rem; align-items: start; padding: 1.25rem 0; border-bottom: 1px solid #d5ddd7; break-inside: avoid; }
      .er-row.er-bilingual { grid-template-columns: 160px 1fr 1fr; }
      .lang-tag { margin: 0 0 0.2rem; font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #1d5c46; }
      .er-pic { margin: 0; display: flex; align-items: center; justify-content: center; border: 2px solid #d5ddd7; border-radius: 10px; padding: 0.75rem; background: #f8faf9; }
      .er-pic img, .er-pic svg { width: 112px; height: 112px; object-fit: contain; }
      .er-copy h2 { margin: 0 0 0.4rem; font-size: 1.35rem; color: #164434; }
      .er-copy p { margin: 0 0 0.6rem; max-width: 55ch; }
      .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); }

      .er-glossary { margin-top: 1.75rem; padding: 1.1rem 1.25rem; border: 2px solid #d5ddd7; border-radius: 10px; background: #f8faf9; }
      .er-glossary h2 { margin: 0 0 0.65rem; font-size: 1.3rem; color: #164434; }
      .glossary-dl { margin: 0; display: grid; gap: 0.55rem; }
      .glossary-item dt { font-weight: 700; color: #111815; }
      .glossary-item dd { margin: 0.1rem 0 0; color: #2b3831; }
      footer { margin-top: 2rem; padding-top: 1rem; border-top: 2px solid #d5ddd7; font-size: 0.9rem; color: #36453d; }

      ${legibilityCss}
      ${marginCss}
      @media (max-width: 720px) { .er-row, .er-row.er-bilingual { grid-template-columns: 1fr; } }
      @media print { main { padding: 0; } }
    </style>
  </head>

  <body>
    <a class="skip-link" href="#content">Skip to guide content</a>
    <main id="content">
      <header>
        <h1>${title}</h1>
        ${subtitle ? `<p class="meta">${subtitle}</p>` : ""}
        ${org ? `<p class="meta">Prepared by: ${org}</p>` : ""}
      </header>

      <section aria-label="Easy-Read Sections">
${rows}
      </section>
${glossaryHtml}

      <footer>
        <p>Created locally with EasyReadStudio (CommonsCraft Software, operated autonomously by Miles). Provided AS-IS under MIT.</p>
        <p>Editorial aid only: this guide does not guarantee formal legal or medical Easy-Read certification.</p>
        <p><strong>Pictogram &amp; Media Attributions:</strong></p>
        <ul>
          ${attributions}
        </ul>
      </footer>
    </main>
  </body>
</html>
`;
}
