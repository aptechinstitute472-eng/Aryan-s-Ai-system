import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBytes,
  parsePageRange,
  sanitizeCsvCell,
  sanitizeFilename,
} from '../lib/utils';
import {
  SAMPLE_DATASET,
  auditDataset,
  cleanWhitespaceRows,
  datasetToCsvString,
  fillEmptyCells,
  removeDuplicateRows,
  standardizeTextColumn,
} from '../lib/dataUtils';
import {
  extractPdfPages,
  generateSamplePdf,
  inspectPdfBytes,
  mergePdfBuffers,
  rotatePdfPages,
} from '../lib/pdfUtils';
import { computeRenamedFilename } from '../lib/fileUtils';

describe('Utility helpers', () => {
  it('formats byte sizes cleanly', () => {
    assert.equal(formatBytes(0), '0 B');
    assert.equal(formatBytes(1024), '1.0 KB');
    assert.equal(formatBytes(5 * 1024 * 1024), '5.0 MB');
  });

  it('neutralizes CSV formula injection characters', () => {
    assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
    assert.equal(sanitizeCsvCell('+cmd'), "'+cmd");
    assert.equal(sanitizeCsvCell('normal, value'), '"normal, value"');
  });

  it('sanitizes unsafe filename characters', () => {
    assert.equal(sanitizeFilename('report:2026/final?.pdf'), 'report_2026_final_.pdf');
  });

  it('parses PDF page ranges accurately', () => {
    assert.deepEqual(parsePageRange('1-3, 5', 6), [0, 1, 2, 4]);
    assert.deepEqual(parsePageRange('4-2', 5), [1, 2, 3]);
    assert.throws(() => parsePageRange('abc', 5));
  });
});

describe('Data Studio auditing and cleaning', () => {
  it('detects empty cells, duplicate rows, whitespace, and invalid emails', () => {
    const audit = auditDataset(SAMPLE_DATASET);
    assert.equal(audit.totalRows, 10);
    assert.equal(audit.duplicateRowCount, 1);
    assert.ok(audit.emptyCellCount >= 2);
    assert.ok(audit.whitespaceIssues >= 2);
    const emailCol = audit.columns.find((c) => c.column === 'Email');
    assert.equal(emailCol?.invalidEmails, 1);
  });

  it('cleans whitespace and removes duplicates', () => {
    const trimmed = cleanWhitespaceRows(SAMPLE_DATASET);
    assert.equal(auditDataset(trimmed).whitespaceIssues, 0);
    const dedup = removeDuplicateRows(trimmed);
    assert.equal(dedup.removed, 1);
    assert.equal(dedup.dataset.rows.length, 9);
  });

  it('standardizes text and fills empty cells', () => {
    const titled = standardizeTextColumn(SAMPLE_DATASET, 'Status', 'title');
    assert.equal(titled.rows[0].Status, 'Paid');
    const filled = fillEmptyCells(titled, 'Unknown');
    assert.equal(auditDataset(filled).emptyCellCount, 0);
    const csv = datasetToCsvString(filled);
    assert.ok(csv.includes('OrderID,Customer,Region'));
  });
});

describe('PDF Studio offline processing', () => {
  it('generates, inspects, merges, extracts, and rotates real PDFs', async () => {
    const pdfA = await generateSamplePdf('Doc A');
    const pdfB = await generateSamplePdf('Doc B');

    const infoA = await inspectPdfBytes(pdfA, 'a.pdf');
    assert.equal(infoA.pageCount, 3);

    const merged = await mergePdfBuffers([pdfA, pdfB]);
    const infoMerged = await inspectPdfBytes(merged, 'merged.pdf');
    assert.equal(infoMerged.pageCount, 6);

    const extracted = await extractPdfPages(merged, [0, 4]);
    const infoExtracted = await inspectPdfBytes(extracted, 'ext.pdf');
    assert.equal(infoExtracted.pageCount, 2);

    const rotated = await rotatePdfPages(extracted, 90);
    const infoRotated = await inspectPdfBytes(rotated, 'rot.pdf');
    assert.equal(infoRotated.dimensions[0].rotation, 90);
  });
});

describe('File Tools batch renamer', () => {
  it('computes renamed filenames predictably', () => {
    const renamed = computeRenamedFilename(
      'My Photo 01.PNG',
      {
        prefix: 'aryan_',
        suffix: '_web',
        find: 'photo',
        replaceWith: 'image',
        lowercase: true,
        addSequence: true,
      },
      2
    );
    assert.equal(renamed, 'aryan_my-photo-01_web_003.png');
  });
});
