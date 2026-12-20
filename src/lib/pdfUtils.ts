import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import JSZip from 'jszip';
import { getBaseName, sanitizeFilename } from './utils';

export interface PdfInfo {
  fileName: string;
  fileSize: number;
  pageCount: number;
  title: string;
  author: string;
  subject: string;
  creator: string;
  producer: string;
  creationDate: string;
  modificationDate: string;
  dimensions: Array<{ page: number; widthPt: number; heightPt: number; rotation: number }>;
}

export async function inspectPdfBytes(
  bytes: Uint8Array,
  fileName: string
): Promise<PdfInfo> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  const pages = doc.getPages();
  const dimensions = pages.map((page, idx) => {
    const size = page.getSize();
    return {
      page: idx + 1,
      widthPt: Math.round(size.width),
      heightPt: Math.round(size.height),
      rotation: page.getRotation().angle,
    };
  });

  const cDate = doc.getCreationDate();
  const mDate = doc.getModificationDate();

  return {
    fileName,
    fileSize: bytes.byteLength,
    pageCount: pages.length,
    title: doc.getTitle() || 'Untitled',
    author: doc.getAuthor() || 'Not specified',
    subject: doc.getSubject() || 'Not specified',
    creator: doc.getCreator() || 'Not specified',
    producer: doc.getProducer() || 'Not specified',
    creationDate: cDate ? cDate.toLocaleDateString() : 'Not specified',
    modificationDate: mDate ? mDate.toLocaleDateString() : 'Not specified',
    dimensions,
  };
}

export async function mergePdfBuffers(buffers: Uint8Array[]): Promise<Uint8Array> {
  if (buffers.length < 2) {
    throw new Error('Select at least two PDF files to merge.');
  }
  const merged = await PDFDocument.create();
  for (const buf of buffers) {
    const src = await PDFDocument.load(buf);
    const indices = src.getPageIndices();
    const copied = await merged.copyPages(src, indices);
    for (const page of copied) {
      merged.addPage(page);
    }
  }
  return merged.save();
}

export async function extractPdfPages(
  bytes: Uint8Array,
  zeroBasedIndices: number[]
): Promise<Uint8Array> {
  if (zeroBasedIndices.length === 0) {
    throw new Error('Specify at least one valid page number to extract.');
  }
  const src = await PDFDocument.load(bytes);
  const total = src.getPageCount();
  const valid = zeroBasedIndices.filter((i) => i >= 0 && i < total);
  if (valid.length === 0) {
    throw new Error(`No requested pages fall within the document range (1–${total}).`);
  }
  const target = await PDFDocument.create();
  const copied = await target.copyPages(src, valid);
  for (const page of copied) {
    target.addPage(page);
  }
  return target.save();
}

export async function splitPdfToZip(
  bytes: Uint8Array,
  originalFileName: string
): Promise<{ zipBlob: Blob; pageCount: number }> {
  const src = await PDFDocument.load(bytes);
  const total = src.getPageCount();
  const zip = new JSZip();
  const base = sanitizeFilename(getBaseName(originalFileName), 'document');

  for (let i = 0; i < total; i++) {
    const single = await PDFDocument.create();
    const [copied] = await single.copyPages(src, [i]);
    single.addPage(copied);
    const pageBytes = await single.save();
    const padded = String(i + 1).padStart(String(total).length, '0');
    zip.file(`${base}_page_${padded}.pdf`, pageBytes);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  return { zipBlob, pageCount: total };
}

export async function rotatePdfPages(
  bytes: Uint8Array,
  angleDelta: 90 | 180 | 270,
  zeroBasedIndices?: number[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();
  const targetSet = zeroBasedIndices && zeroBasedIndices.length > 0 ? new Set(zeroBasedIndices) : null;

  pages.forEach((page, idx) => {
    if (!targetSet || targetSet.has(idx)) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + angleDelta) % 360));
    }
  });

  return doc.save();
}

/**
 * Generates a real multi-page sample PDF locally so users can immediately test
 * Inspect, Merge, Split, Extract, and Rotate offline.
 */
export async function generateSamplePdf(label = 'ARYAN AI Sample Report'): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(label);
  doc.setAuthor('ARYAN AI');
  doc.setSubject('Offline PDF Studio Demonstration Document');
  doc.setCreator('ARYAN PDF Studio');

  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  const pagesMeta = [
    {
      heading: 'Page 1 — Executive Summary',
      body: 'This document was generated locally on your device with zero server uploads. You can inspect its metadata, rotate individual pages, extract a page range, split every page into a ZIP archive, or merge it with another PDF.',
    },
    {
      heading: 'Page 2 — Local-First Privacy Architecture',
      body: 'All PDF parsing, page copying, merging, splitting, and rotation happen inside your browser runtime via pdf-lib. Your confidential contracts, invoices, and reports remain strictly under your control.',
    },
    {
      heading: 'Page 3 — Cross-Platform Release Target',
      body: 'ARYAN AI is designed to run cleanly as an installable Progressive Web App, a Windows Tauri desktop application (ARYAN-AI-Setup.exe), and an Android Capacitor application (ARYAN-AI.apk).',
    },
  ];

  pagesMeta.forEach((info, index) => {
    const page = doc.addPage([595, 842]);
    page.drawRectangle({ x: 0, y: 782, width: 595, height: 60, color: rgb(0.043, 0.071, 0.125) });
    page.drawText('ARYAN AI', { x: 42, y: 805, size: 16, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText(`Document · Page ${index + 1} of ${pagesMeta.length}`, {
      x: 420,
      y: 807,
      size: 10,
      font: fontRegular,
      color: rgb(0.58, 0.77, 1),
    });

    page.drawText(info.heading, {
      x: 42,
      y: 720,
      size: 18,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });

    // Simple line wrap
    const words = info.body.split(' ');
    let line = '';
    let y = 678;
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (candidate.length > 74) {
        page.drawText(line, { x: 42, y, size: 12, font: fontRegular, color: rgb(0.22, 0.28, 0.36) });
        line = word;
        y -= 20;
      } else {
        line = candidate;
      }
    }
    if (line) {
      page.drawText(line, { x: 42, y, size: 12, font: fontRegular, color: rgb(0.22, 0.28, 0.36) });
    }

    page.drawLine({
      start: { x: 42, y: 60 },
      end: { x: 553, y: 60 },
      thickness: 0.5,
      color: rgb(0.8, 0.84, 0.88),
    });
    page.drawText('Generated offline by ARYAN PDF Studio · Local processing verified', {
      x: 42,
      y: 42,
      size: 9,
      font: fontRegular,
      color: rgb(0.45, 0.52, 0.6),
    });
  });

  return doc.save();
}
