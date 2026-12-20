import * as XLSX from 'xlsx';
import { sanitizeCsvCell } from './utils';

export type DataRow = Record<string, string | number | boolean | null>;

export interface Dataset {
  fileName: string;
  sheetName: string;
  columns: string[];
  rows: DataRow[];
}

export interface ColumnSummary {
  column: string;
  nonEmpty: number;
  empty: number;
  unique: number;
  inferredType: 'number' | 'text' | 'mixed' | 'email' | 'empty';
  min?: number;
  max?: number;
  mean?: number;
  invalidEmails?: number;
}

export interface DataAudit {
  totalRows: number;
  totalColumns: number;
  emptyCellCount: number;
  duplicateRowCount: number;
  duplicateIndices: Set<number>;
  whitespaceIssues: number;
  columns: ColumnSummary[];
}

export const SAMPLE_DATASET: Dataset = {
  fileName: 'sample-sales-ledger.csv',
  sheetName: 'Orders',
  columns: ['OrderID', 'Customer', 'Region', 'Category', 'Amount', 'Email', 'Status'],
  rows: [
    { OrderID: 'ORD-101', Customer: '  Aarav Mehta ', Region: 'North', Category: 'Software', Amount: 420, Email: 'aarav@example.com', Status: 'paid' },
    { OrderID: 'ORD-102', Customer: 'Zoya Khan', Region: 'West', Category: 'Hardware', Amount: 1280, Email: 'zoya@example.com', Status: 'Paid' },
    { OrderID: 'ORD-103', Customer: 'Kabir Sharma', Region: 'South', Category: 'Services', Amount: 650, Email: 'kabir-invalid', Status: 'pending' },
    { OrderID: 'ORD-102', Customer: 'Zoya Khan', Region: 'West', Category: 'Hardware', Amount: 1280, Email: 'zoya@example.com', Status: 'Paid' },
    { OrderID: 'ORD-104', Customer: 'Maya Nair', Region: 'East', Category: 'Software', Amount: 890, Email: 'maya@example.com', Status: 'paid' },
    { OrderID: 'ORD-105', Customer: 'Rohan Verma', Region: 'North', Category: 'Services', Amount: null, Email: '', Status: 'Pending' },
    { OrderID: 'ORD-106', Customer: 'Sara Ali', Region: 'West', Category: 'Software', Amount: 540, Email: 'sara@example.com', Status: 'PAID' },
    { OrderID: 'ORD-107', Customer: '  Dev Patel', Region: 'South', Category: 'Hardware', Amount: 1620, Email: 'dev@example.com', Status: 'paid' },
    { OrderID: 'ORD-108', Customer: 'Ananya Roy', Region: 'East', Category: 'Software', Amount: 730, Email: 'ananya@example.com', Status: 'refunded' },
    { OrderID: 'ORD-109', Customer: 'Vikram Singh', Region: 'North', Category: 'Hardware', Amount: 950, Email: 'vikram@example.com', Status: 'Paid' },
  ],
};

export async function parseSpreadsheetFile(file: File): Promise<Dataset> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) {
    throw new Error('The uploaded file contains no readable sheets.');
  }
  const worksheet = workbook.Sheets[firstSheet];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: null,
    raw: true,
  });

  if (rawRows.length === 0) {
    throw new Error('No data rows found in the uploaded file.');
  }

  const colSet = new Set<string>();
  rawRows.forEach((row) => Object.keys(row).forEach((k) => colSet.add(k)));
  const columns = Array.from(colSet);

  const rows: DataRow[] = rawRows.map((row) => {
    const clean: DataRow = {};
    for (const col of columns) {
      const val = row[col];
      if (val === undefined || val === null || val === '') {
        clean[col] = null;
      } else if (typeof val === 'number' || typeof val === 'boolean' || typeof val === 'string') {
        clean[col] = val;
      } else {
        clean[col] = String(val);
      }
    }
    return clean;
  });

  return {
    fileName: file.name,
    sheetName: firstSheet,
    columns,
    rows,
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isCellEmpty(value: unknown): boolean {
  return value === null || value === undefined || String(value).trim() === '';
}

export function auditDataset(dataset: Dataset): DataAudit {
  let emptyCellCount = 0;
  let whitespaceIssues = 0;
  const seenSignatures = new Set<string>();
  const duplicateIndices = new Set<number>();

  dataset.rows.forEach((row, rowIdx) => {
    const signature = dataset.columns
      .map((col) => {
        const val = row[col];
        return isCellEmpty(val) ? '' : String(val).trim().toLowerCase();
      })
      .join('\u0001');
    if (seenSignatures.has(signature)) {
      duplicateIndices.add(rowIdx);
    } else {
      seenSignatures.add(signature);
    }

    for (const col of dataset.columns) {
      const val = row[col];
      if (isCellEmpty(val)) {
        emptyCellCount++;
      } else if (typeof val === 'string' && (val !== val.trim() || /\s{2,}/.test(val))) {
        whitespaceIssues++;
      }
    }
  });

  const columns: ColumnSummary[] = dataset.columns.map((col) => {
    let nonEmpty = 0;
    let empty = 0;
    let numericCount = 0;
    let textCount = 0;
    const nums: number[] = [];
    const uniqueValues = new Set<string>();
    const looksLikeEmailCol = col.toLowerCase().includes('email') || col.toLowerCase().includes('mail');
    let invalidEmails = 0;

    for (const row of dataset.rows) {
      const val = row[col];
      if (isCellEmpty(val)) {
        empty++;
        continue;
      }
      nonEmpty++;
      const str = String(val).trim();
      uniqueValues.add(str);

      const maybeNum = typeof val === 'number' ? val : Number(str.replace(/,/g, ''));
      if (Number.isFinite(maybeNum) && str !== '') {
        numericCount++;
        nums.push(maybeNum);
      } else {
        textCount++;
      }

      if (looksLikeEmailCol && !EMAIL_RE.test(str)) {
        invalidEmails++;
      }
    }

    let inferredType: ColumnSummary['inferredType'] = 'empty';
    if (nonEmpty === 0) inferredType = 'empty';
    else if (looksLikeEmailCol) inferredType = 'email';
    else if (numericCount === nonEmpty) inferredType = 'number';
    else if (textCount === nonEmpty) inferredType = 'text';
    else inferredType = 'mixed';

    const summary: ColumnSummary = {
      column: col,
      nonEmpty,
      empty,
      unique: uniqueValues.size,
      inferredType,
    };
    if (looksLikeEmailCol) summary.invalidEmails = invalidEmails;
    if (nums.length > 0 && inferredType === 'number') {
      summary.min = Math.min(...nums);
      summary.max = Math.max(...nums);
      summary.mean = nums.reduce((a, b) => a + b, 0) / nums.length;
    }
    return summary;
  });

  return {
    totalRows: dataset.rows.length,
    totalColumns: dataset.columns.length,
    emptyCellCount,
    duplicateRowCount: duplicateIndices.size,
    duplicateIndices,
    whitespaceIssues,
    columns,
  };
}

export function cleanWhitespaceRows(dataset: Dataset): Dataset {
  const rows = dataset.rows.map((row) => {
    const next: DataRow = {};
    for (const col of dataset.columns) {
      const val = row[col];
      if (typeof val === 'string') {
        const trimmed = val.trim().replace(/\s{2,}/g, ' ');
        next[col] = trimmed === '' ? null : trimmed;
      } else {
        next[col] = val;
      }
    }
    return next;
  });
  return { ...dataset, rows };
}

export function removeDuplicateRows(dataset: Dataset): { dataset: Dataset; removed: number } {
  const seen = new Set<string>();
  const kept: DataRow[] = [];
  for (const row of dataset.rows) {
    const sig = dataset.columns
      .map((col) => (isCellEmpty(row[col]) ? '' : String(row[col]).trim().toLowerCase()))
      .join('\u0001');
    if (!seen.has(sig)) {
      seen.add(sig);
      kept.push(row);
    }
  }
  return {
    dataset: { ...dataset, rows: kept },
    removed: dataset.rows.length - kept.length,
  };
}

export function standardizeTextColumn(
  dataset: Dataset,
  column: string,
  mode: 'title' | 'upper' | 'lower'
): Dataset {
  const rows = dataset.rows.map((row) => {
    const val = row[column];
    if (typeof val !== 'string' || val.trim() === '') return row;
    let transformed = val.trim();
    if (mode === 'upper') transformed = transformed.toUpperCase();
    else if (mode === 'lower') transformed = transformed.toLowerCase();
    else {
      transformed = transformed
        .toLowerCase()
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    }
    return { ...row, [column]: transformed };
  });
  return { ...dataset, rows };
}

export function fillEmptyCells(dataset: Dataset, fallbackValue: string): Dataset {
  const rows = dataset.rows.map((row) => {
    const next: DataRow = {};
    for (const col of dataset.columns) {
      next[col] = isCellEmpty(row[col]) ? fallbackValue : row[col];
    }
    return next;
  });
  return { ...dataset, rows };
}

export function datasetToCsvString(dataset: Dataset): string {
  const header = dataset.columns.map(sanitizeCsvCell).join(',');
  const lines = dataset.rows.map((row) =>
    dataset.columns.map((col) => sanitizeCsvCell(row[col])).join(',')
  );
  return [header, ...lines].join('\r\n');
}

export function datasetToExcelBlob(dataset: Dataset): Blob {
  const sheet = XLSX.utils.json_to_sheet(dataset.rows, { header: dataset.columns });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, dataset.sheetName.slice(0, 31) || 'Sheet1');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
