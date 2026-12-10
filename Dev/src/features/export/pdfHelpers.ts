// @module: easyreadstudio.features.export.pdfHelpers
// @purpose: Shared PDF text-wrapping, ASCII-safe encoding, base64 image decoding, and column drawing helpers.
// @depends-on: pdf-lib
// @exports: wrapLines, toAsciiSafe, decodeImageDataUrl, wrapParagraphs, drawTextColumn

import type { PDFFont, PDFPage } from "pdf-lib";
import { rgb } from "pdf-lib";

export function wrapLines(text: string, maxChars: number): string[] {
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

export function wrapParagraphs(rawText: string, maxChars: number): string[] {
  const paras = rawText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (paras.length === 0) {
    return [""];
  }
  return paras.flatMap((para) => wrapLines(para, maxChars));
}

export function toAsciiSafe(text: string): string {
  return text.replaceAll(/[^\x20-\x7E]/g, "?");
}

export function decodeImageDataUrl(
  dataUrl: string
): { kind: "png" | "jpg"; bytes: Uint8Array } | null {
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

export interface ColumnDrawInput {
  page: PDFPage;
  x: number;
  topY: number;
  lineStep: number;
  heading: string;
  bodyLines: readonly string[];
  langLabel?: string;
  fontRegular: PDFFont;
  fontBold: PDFFont;
}

export function drawTextColumn(input: ColumnDrawInput): void {
  let cursorY = input.topY;
  if (input.langLabel) {
    input.page.drawText(toAsciiSafe(input.langLabel.toUpperCase()), {
      x: input.x,
      y: cursorY,
      size: 8.5,
      font: input.fontBold,
      color: rgb(0.11, 0.36, 0.27)
    });
    cursorY -= 12;
  }
  input.page.drawText(toAsciiSafe(input.heading), {
    x: input.x,
    y: cursorY,
    size: input.langLabel ? 12 : 14,
    font: input.fontBold,
    color: rgb(0.08, 0.12, 0.1)
  });
  let lineY = cursorY - 18;
  const bodySize = input.langLabel ? 10.5 : 11.5;
  for (const line of input.bodyLines) {
    input.page.drawText(toAsciiSafe(line), {
      x: input.x,
      y: lineY,
      size: bodySize,
      font: input.fontRegular,
      color: rgb(0.12, 0.14, 0.13)
    });
    lineY -= input.lineStep;
  }
}
