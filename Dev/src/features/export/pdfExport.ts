// @module: easyreadstudio.features.export.pdfExport
// @purpose: Local print-ready Accessible PDF generator supporting standard and bilingual side-by-side layouts via pdf-lib.
// @depends-on: pdf-lib, easyreadstudio.core.types, easyreadstudio.features.export.pdfHelpers
// @exports: PdfPictogramLookup, buildAccessiblePdfBytes

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { EasyReadBlock, EasyReadDocument, PictogramItem } from "../../core/types";
import {
  decodeImageDataUrl,
  drawTextColumn,
  toAsciiSafe,
  wrapLines,
  wrapParagraphs
} from "./pdfHelpers";

export interface PdfPictogramLookup {
  resolvePictogram: (block: EasyReadBlock) => PictogramItem;
  collectAttributions: (blocks: readonly EasyReadBlock[]) => string[];
}

export async function buildAccessiblePdfBytes(
  doc: EasyReadDocument,
  lookup: PdfPictogramLookup
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(toAsciiSafe(doc.title));
  pdf.setCreator("EasyReadStudio (CommonsCraft Software)");
  pdf.setProducer("pdf-lib (local browser export)");

  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 612;
  const pageHeight = 792;
  const wideMargins = Boolean(doc.layoutPrefs?.widePrintMargins);
  const highLegibility = Boolean(doc.layoutPrefs?.highLegibilityFont);
  const bilingualMode = Boolean(doc.layoutPrefs?.bilingualMode);
  const primaryLang = doc.layoutPrefs?.primaryLangLabel?.trim() || "English";
  const secondaryLang = doc.layoutPrefs?.secondaryLangLabel?.trim() || "Spanish";
  const margin = wideMargins ? 64 : 44;
  const wrapWidth = bilingualMode ? (wideMargins ? 23 : 27) : wideMargins ? 46 : 54;
  const lineStep = highLegibility ? 17 : 15;

  let page = pdf.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - margin;

  page.drawText(toAsciiSafe(doc.title), {
    x: margin,
    y: cursorY,
    size: 20,
    font: fontBold,
    color: rgb(0.11, 0.36, 0.27)
  });
  cursorY -= 24;

  if (doc.subtitle.trim()) {
    page.drawText(toAsciiSafe(doc.subtitle.trim()), {
      x: margin,
      y: cursorY,
      size: 12,
      font: fontRegular,
      color: rgb(0.2, 0.24, 0.22)
    });
    cursorY -= 18;
  }

  if (doc.organization.trim()) {
    page.drawText(toAsciiSafe(`Prepared by: ${doc.organization.trim()}`), {
      x: margin,
      y: cursorY,
      size: 10,
      font: fontRegular,
      color: rgb(0.28, 0.33, 0.3)
    });
    cursorY -= 16;
  }

  cursorY -= 10;

  for (const [index, block] of doc.blocks.entries()) {
    const pic = lookup.resolvePictogram(block);
    const primaryLines = wrapParagraphs(block.bodyText, wrapWidth);
    const secondaryLines = bilingualMode
      ? wrapParagraphs(block.secondaryBodyText ?? "", wrapWidth)
      : [];
    const maxLines = Math.max(primaryLines.length, secondaryLines.length);
    const headerPad = bilingualMode ? 50 : 36;
    const rowHeight = Math.max(96, headerPad + maxLines * lineStep);

    if (cursorY - rowHeight < margin + 56) {
      page = pdf.addPage([pageWidth, pageHeight]);
      cursorY = pageHeight - margin;
    }

    const boxTop = cursorY;
    const picBoxSize = 84;
    page.drawRectangle({
      x: margin,
      y: boxTop - picBoxSize,
      width: picBoxSize,
      height: picBoxSize,
      borderColor: rgb(0.75, 0.8, 0.77),
      borderWidth: 1.5,
      color: rgb(0.96, 0.98, 0.97)
    });

    let drewCustomImage = false;
    if (block.customImageDataUrl) {
      const decoded = decodeImageDataUrl(block.customImageDataUrl);
      if (decoded) {
        try {
          const embedded =
            decoded.kind === "png"
              ? await pdf.embedPng(decoded.bytes)
              : await pdf.embedJpg(decoded.bytes);
          const inner = picBoxSize - 8;
          const scale = Math.min(inner / embedded.width, inner / embedded.height);
          const drawW = embedded.width * scale;
          const drawH = embedded.height * scale;
          page.drawImage(embedded, {
            x: margin + (picBoxSize - drawW) / 2,
            y: boxTop - picBoxSize + (picBoxSize - drawH) / 2,
            width: drawW,
            height: drawH
          });
          drewCustomImage = true;
        } catch {
          drewCustomImage = false;
        }
      }
    }

    if (!drewCustomImage) {
      const badgeLines = wrapLines(pic.label, 12).slice(0, 2);
      badgeLines.forEach((line, idx) => {
        page.drawText(toAsciiSafe(line), {
          x: margin + 8,
          y: boxTop - 36 - idx * 14,
          size: 10,
          font: fontBold,
          color: rgb(0.11, 0.36, 0.27)
        });
      });
    }

    const textX = margin + picBoxSize + 18;
    const primaryHeading = block.heading.trim() || `Section ${index + 1}`;
    if (bilingualMode) {
      const remainingWidth = pageWidth - margin - textX;
      const colGap = 14;
      const colWidth = (remainingWidth - colGap) / 2;
      const headingLines = wrapLines(primaryHeading, 24);
      const secHeading = block.secondaryHeading?.trim() || `${secondaryLang} ${index + 1}`;
      drawTextColumn({
        page,
        x: textX,
        topY: boxTop - 14,
        lineStep,
        heading: headingLines[0] ?? primaryHeading,
        bodyLines: primaryLines,
        langLabel: primaryLang,
        fontRegular,
        fontBold
      });
      drawTextColumn({
        page,
        x: textX + colWidth + colGap,
        topY: boxTop - 14,
        lineStep,
        heading: wrapLines(secHeading, 24)[0] ?? secHeading,
        bodyLines: secondaryLines,
        langLabel: secondaryLang,
        fontRegular,
        fontBold
      });
    } else {
      drawTextColumn({
        page,
        x: textX,
        topY: boxTop - 16,
        lineStep,
        heading: primaryHeading,
        bodyLines: primaryLines,
        fontRegular,
        fontBold
      });
    }

    cursorY -= rowHeight + 14;
  }

  const glossaryItems = (doc.glossary ?? []).filter(
    (g) => g.term.trim().length > 0 && g.plainDefinition.trim().length > 0
  );
  if (glossaryItems.length > 0) {
    if (cursorY < margin + 100) {
      page = pdf.addPage([pageWidth, pageHeight]);
      cursorY = pageHeight - margin;
    }
    page.drawText("Hard Words Explained (Glossary)", {
      x: margin,
      y: cursorY,
      size: 13,
      font: fontBold,
      color: rgb(0.11, 0.36, 0.27)
    });
    cursorY -= 18;
    for (const item of glossaryItems) {
      const defLines = wrapLines(`${item.term}: ${item.plainDefinition}`, wideMargins ? 64 : 76);
      if (cursorY - defLines.length * lineStep < margin + 48) {
        page = pdf.addPage([pageWidth, pageHeight]);
        cursorY = pageHeight - margin;
      }
      for (const line of defLines) {
        page.drawText(toAsciiSafe(line), {
          x: margin,
          y: cursorY,
          size: 10.5,
          font: fontRegular,
          color: rgb(0.12, 0.14, 0.13)
        });
        cursorY -= lineStep - 1;
      }
      cursorY -= 4;
    }
    cursorY -= 8;
  }

  if (cursorY < margin + 48) {
    page = pdf.addPage([pageWidth, pageHeight]);
    cursorY = pageHeight - margin;
  }

  const attrs = lookup.collectAttributions(doc.blocks).join("; ");
  page.drawText(
    toAsciiSafe("Created locally with EasyReadStudio (CommonsCraft Software, MIT, AS-IS)."),
    { x: margin, y: margin + 22, size: 8.5, font: fontRegular, color: rgb(0.32, 0.36, 0.34) }
  );
  page.drawText(toAsciiSafe(`Attributions: ${attrs}`), {
    x: margin,
    y: margin + 10,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.32, 0.36, 0.34)
  });

  return pdf.save();
}
