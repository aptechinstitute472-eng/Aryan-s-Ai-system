import JSZip from 'jszip';
import { getBaseName, getExtension, sanitizeCsvCell, sanitizeFilename, sha256Hex } from './utils';

export interface FileInspection {
  name: string;
  baseName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  lastModified: string;
  sha256: string;
  previewText?: string;
}

export async function inspectFile(file: File): Promise<FileInspection> {
  const buffer = await file.arrayBuffer();
  const sha256 = await sha256Hex(buffer);
  const ext = getExtension(file.name);
  const textExtensions = new Set(['txt', 'md', 'csv', 'json', 'xml', 'html', 'css', 'js', 'ts', 'log', 'svg']);
  let previewText: string | undefined;

  if (file.type.startsWith('text/') || textExtensions.has(ext)) {
    const decoder = new TextDecoder('utf-8', { fatal: false });
    previewText = decoder.decode(buffer.slice(0, 2000));
  }

  return {
    name: file.name,
    baseName: getBaseName(file.name),
    extension: ext || 'none',
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    lastModified: new Date(file.lastModified).toLocaleString(),
    sha256,
    previewText,
  };
}

export interface RenameRule {
  prefix: string;
  suffix: string;
  find: string;
  replaceWith: string;
  lowercase: boolean;
  addSequence: boolean;
}

export function computeRenamedFilename(original: string, rule: RenameRule, index: number): string {
  const ext = getExtension(original);
  let base = getBaseName(original);

  if (rule.find.trim() !== '') {
    base = base.split(rule.find).join(rule.replaceWith);
  }
  if (rule.lowercase) {
    base = base.toLowerCase().replace(/\s+/g, '-');
  }
  const seq = rule.addSequence ? `_${String(index + 1).padStart(3, '0')}` : '';
  const combined = `${rule.prefix}${base}${rule.suffix}${seq}`;
  const safeBase = sanitizeFilename(combined, `file_${index + 1}`);
  return ext ? `${safeBase}.${ext}` : safeBase;
}

export async function compressFilesToZip(
  entries: Array<{ file: File; outputName?: string }>,
  compressionLevel: 1 | 6 | 9 = 6
): Promise<{ blob: Blob; originalTotalBytes: number; compressedBytes: number; ratioPercent: number }> {
  const zip = new JSZip();
  let originalTotalBytes = 0;

  for (const entry of entries) {
    const name = sanitizeFilename(entry.outputName || entry.file.name);
    const bytes = await entry.file.arrayBuffer();
    originalTotalBytes += bytes.byteLength;
    zip.file(name, bytes);
  }

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: compressionLevel },
  });

  const compressedBytes = blob.size;
  const ratioPercent =
    originalTotalBytes > 0
      ? Math.round(((originalTotalBytes - compressedBytes) / originalTotalBytes) * 100)
      : 0;

  return { blob, originalTotalBytes, compressedBytes, ratioPercent };
}

export type SupportedConversionTarget =
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'text/csv'
  | 'application/json'
  | 'text/plain'
  | 'text/html';

export interface ConversionResult {
  blob: Blob;
  outputName: string;
  targetMime: string;
}

export function getSupportedTargetsForFile(file: File): Array<{ label: string; target: SupportedConversionTarget; ext: string }> {
  const ext = getExtension(file.name);
  const mime = file.type;

  if (mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/webp' || ['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    return [
      { label: 'PNG Image (.png)', target: 'image/png', ext: 'png' },
      { label: 'JPEG Image (.jpg)', target: 'image/jpeg', ext: 'jpg' },
      { label: 'WebP Image (.webp)', target: 'image/webp', ext: 'webp' },
    ];
  }

  if (ext === 'json' || mime === 'application/json') {
    return [
      { label: 'CSV Spreadsheet (.csv)', target: 'text/csv', ext: 'csv' },
      { label: 'Plain Text (.txt)', target: 'text/plain', ext: 'txt' },
    ];
  }

  if (ext === 'csv' || mime === 'text/csv') {
    return [
      { label: 'JSON Array (.json)', target: 'application/json', ext: 'json' },
      { label: 'Plain Text (.txt)', target: 'text/plain', ext: 'txt' },
    ];
  }

  if (ext === 'md' || ext === 'txt' || mime === 'text/plain') {
    return [
      { label: 'HTML Document (.html)', target: 'text/html', ext: 'html' },
      { label: 'Plain Text (.txt)', target: 'text/plain', ext: 'txt' },
    ];
  }

  return [];
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseSimpleCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && inQuotes && line[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export async function convertFileClientSide(
  file: File,
  target: SupportedConversionTarget,
  quality = 0.9
): Promise<ConversionResult> {
  const base = sanitizeFilename(getBaseName(file.name), 'converted');
  const ext = getExtension(file.name);

  // Image conversions via HTML Canvas
  if (target.startsWith('image/')) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not decode the selected image file.'));
        el.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas rendering context unavailable.');
      if (target === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Image conversion failed.'))),
          target,
          quality
        );
      });
      const outExt = target === 'image/jpeg' ? 'jpg' : target === 'image/webp' ? 'webp' : 'png';
      return { blob, outputName: `${base}.${outExt}`, targetMime: target };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const text = await file.text();

  // JSON -> CSV
  if ((ext === 'json' || file.type === 'application/json') && target === 'text/csv') {
    const parsed = JSON.parse(text) as unknown;
    const rows = Array.isArray(parsed) ? parsed : [parsed];
    if (rows.length === 0 || typeof rows[0] !== 'object' || rows[0] === null) {
      throw new Error('JSON must be an object or an array of objects to convert to CSV.');
    }
    const keys = Array.from(
      new Set(
        rows.flatMap((item) =>
          typeof item === 'object' && item !== null ? Object.keys(item as Record<string, unknown>) : []
        )
      )
    );
    const csv = [
      keys.map(sanitizeCsvCell).join(','),
      ...rows.map((item) => {
        const obj = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {};
        return keys.map((k) => sanitizeCsvCell(obj[k])).join(',');
      }),
    ].join('\r\n');
    return {
      blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      outputName: `${base}.csv`,
      targetMime: 'text/csv',
    };
  }

  // CSV -> JSON
  if ((ext === 'csv' || file.type === 'text/csv') && target === 'application/json') {
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
    if (lines.length < 2) {
      throw new Error('CSV must include a header row and at least one data row.');
    }
    const headers = parseSimpleCsvLine(lines[0]).map((h) => h.trim());
    const data = lines.slice(1).map((line) => {
      const cells = parseSimpleCsvLine(line);
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h || `column_${i + 1}`] = cells[i] ?? '';
      });
      return obj;
    });
    return {
      blob: new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' }),
      outputName: `${base}.json`,
      targetMime: 'application/json',
    };
  }

  // Text / Markdown -> Safe escaped HTML
  if (target === 'text/html') {
    const bodyLines = text
      .split(/\r?\n/)
      .map((line) => {
        if (line.startsWith('# ')) return `<h1>${escapeHtml(line.slice(2))}</h1>`;
        if (line.startsWith('## ')) return `<h2>${escapeHtml(line.slice(3))}</h2>`;
        if (line.startsWith('### ')) return `<h3>${escapeHtml(line.slice(4))}</h3>`;
        if (line.trim() === '') return '';
        return `<p>${escapeHtml(line)}</p>`;
      })
      .join('\n');
    const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${escapeHtml(base)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#0f172a;}</style>
</head>
<body>
${bodyLines}
</body>
</html>`;
    return {
      blob: new Blob([html], { type: 'text/html;charset=utf-8' }),
      outputName: `${base}.html`,
      targetMime: 'text/html',
    };
  }

  if (target === 'text/plain') {
    return {
      blob: new Blob([text], { type: 'text/plain;charset=utf-8' }),
      outputName: `${base}.txt`,
      targetMime: 'text/plain',
    };
  }

  throw new Error(`Conversion from .${ext || 'unknown'} to ${target} is not supported locally.`);
}
