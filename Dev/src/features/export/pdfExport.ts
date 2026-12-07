// @module: easyreadstudio.features.export.pdfExport
// @purpose: Local two-column print-ready Accessible PDF generator using pdf-lib.
// @depends-on: pdf-lib, easyreadstudio.core.types
// @exports: buildAccessiblePdfBytes

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { EasyReadBlock, EasyReadDocument, PictogramItem } from "../../core/types";

export interface PdfPictogramLookup {
  resolvePictogram: (block: EasyReadBlock) => PictogramItem;
  collectAttributions: (blocks: readonly EasyReadBlock[]) => string[];
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [""];
  }

  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

function toAsciiSafe(text: string): string {
  return text.replaceAll(/[^\x20-\x7E]/g, "?");
}

function decodeImageDataUrl(dataUrl: string): { kind: "png" | "jpg"; bytes: Uint8Array } | null {
  const match = /^data:image\/(png|jpe?g);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!match) {
    return null;
  }
  const mime = (match[1] ?? "").toLowerCase();
  const raw = atob(match[2] ?? "");
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return { kind: mime === "png" ? "png" : "jpg", bytes };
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
  const margin = wideMargins ? 64 : 44;
  const wrapWidth = wideMargins ? 46 : 54;
  const lineStep = highLegibility ? 18 : 16;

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
    const bodyParagraphs = block.bodyText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    const wrappedBody = bodyParagraphs.flatMap((para) => wrapLines(para, wrapWidth));
    const rowHeight = Math.max(96, 36 + wrappedBody.length * lineStep);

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

    const textX = margin + picBoxSize + 20;
    const headingText = block.heading.trim() || `Section ${index + 1}`;
    page.drawText(toAsciiSafe(headingText), {
      x: textX,
      y: boxTop - 16,
      size: 14,
      font: fontBold,
      color: rgb(0.08, 0.12, 0.1)
    });

    let lineY = boxTop - 36;
    for (const line of wrappedBody) {
      page.drawText(toAsciiSafe(line), {
        x: textX,
        y: lineY,
        size: 11.5,
        font: fontRegular,
        color: rgb(0.12, 0.14, 0.13)
      });
      lineY -= lineStep;
    }

    cursorY -= rowHeight + 14;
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
