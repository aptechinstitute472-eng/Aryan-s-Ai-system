import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FilePlus2,
  FileText,
  Layers,
  RotateCw,
  Scissors,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  extractPdfPages,
  generateSamplePdf,
  inspectPdfBytes,
  mergePdfBuffers,
  rotatePdfPages,
  splitPdfToZip,
  type PdfInfo,
} from '../lib/pdfUtils';
import { addFileHistory } from '../lib/db';
import { downloadBlob, formatBytes, generateId, getBaseName, parsePageRange } from '../lib/utils';

type PdfTab = 'inspect' | 'merge' | 'split' | 'extract' | 'rotate';

interface LoadedPdf {
  id: string;
  name: string;
  bytes: Uint8Array;
  info: PdfInfo;
}

interface PdfStudioProps {
  onDataChange: () => void;
}

export const PdfStudio: React.FC<PdfStudioProps> = ({ onDataChange }) => {
  const [tab, setTab] = useState<PdfTab>('inspect');
  const [files, setFiles] = useState<LoadedPdf[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [extractRange, setExtractRange] = useState('1-2');
  const [rotateAngle, setRotateAngle] = useState<90 | 180 | 270>(90);
  const [rotateRange, setRotateRange] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedPdf = files.find((f) => f.id === selectedId) ?? files[0] ?? null;

  const logHistory = async (name: string, action: string, sizeBytes: number) => {
    await addFileHistory({
      id: generateId('pdf'),
      name,
      module: 'pdf-studio',
      action,
      sizeBytes,
      createdAt: new Date().toISOString(),
    }).catch(() => {});
    onDataChange();
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setStatus(null);
    setBusy(true);
    try {
      const added: LoadedPdf[] = [];
      for (const file of Array.from(fileList)) {
        if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
          throw new Error(`"${file.name}" is not a PDF file.`);
        }
        const buf = new Uint8Array(await file.arrayBuffer());
        const info = await inspectPdfBytes(buf, file.name);
        added.push({
          id: generateId('doc'),
          name: file.name,
          bytes: buf,
          info,
        });
      }
      setFiles((prev) => {
        const next = [...prev, ...added];
        if (!selectedId && added[0]) setSelectedId(added[0].id);
        return next;
      });
      setStatus(`Loaded ${added.length} PDF ${added.length === 1 ? 'document' : 'documents'} locally.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read the PDF file. Encrypted or corrupted files may not open locally.'
      );
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLoadSample = async () => {
    setError(null);
    setStatus(null);
    setBusy(true);
    try {
      const idx = files.length + 1;
      const name = `ARYAN-AI-Sample-${idx}.pdf`;
      const bytes = await generateSamplePdf(`ARYAN AI Sample Document ${idx}`);
      const info = await inspectPdfBytes(bytes, name);
      const record: LoadedPdf = { id: generateId('sample'), name, bytes, info };
      setFiles((prev) => [...prev, record]);
      setSelectedId(record.id);
      setStatus(`Generated "${name}" (${info.pageCount} pages) locally for testing.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create sample PDF.');
    } finally {
      setBusy(false);
    }
  };

  const moveFile = (index: number, delta: number) => {
    setFiles((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const removeFile = (id: string) => {
    setFiles((prev) => {
      const next = prev.filter((f) => f.id !== id);
      if (selectedId === id) setSelectedId(next[0]?.id ?? null);
      return next;
    });
  };

  const handleMerge = async () => {
    setError(null);
    setStatus(null);
    if (files.length < 2) {
      setError('Load at least 2 PDF files to merge them together.');
      return;
    }
    setBusy(true);
    try {
      const mergedBytes = await mergePdfBuffers(files.map((f) => f.bytes));
      const outName = 'aryan-ai-merged.pdf';
      downloadBlob(new Blob([mergedBytes.slice()], { type: 'application/pdf' }), outName);
      await logHistory(outName, `Merged ${files.length} PDFs`, mergedBytes.byteLength);
      setStatus(`Merged ${files.length} documents (${formatBytes(mergedBytes.byteLength)}) and started download.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Merge failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSplit = async () => {
    setError(null);
    setStatus(null);
    if (!selectedPdf) {
      setError('Select a PDF document to split.');
      return;
    }
    setBusy(true);
    try {
      const { zipBlob, pageCount } = await splitPdfToZip(selectedPdf.bytes, selectedPdf.name);
      const outName = `${getBaseName(selectedPdf.name)}_split_pages.zip`;
      downloadBlob(zipBlob, outName);
      await logHistory(outName, `Split into ${pageCount} PDFs`, zipBlob.size);
      setStatus(`Split "${selectedPdf.name}" into ${pageCount} separate PDF files inside ${outName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Split failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleExtract = async () => {
    setError(null);
    setStatus(null);
    if (!selectedPdf) {
      setError('Select a PDF document first.');
      return;
    }
    setBusy(true);
    try {
      const indices = parsePageRange(extractRange, selectedPdf.info.pageCount);
      if (indices.length === 0) {
        throw new Error(`Enter pages between 1 and ${selectedPdf.info.pageCount} (for example: 1-2, 3).`);
      }
      const extractedBytes = await extractPdfPages(selectedPdf.bytes, indices);
      const outName = `${getBaseName(selectedPdf.name)}_extracted.pdf`;
      downloadBlob(new Blob([extractedBytes.slice()], { type: 'application/pdf' }), outName);
      await logHistory(outName, `Extracted ${indices.length} page(s)`, extractedBytes.byteLength);
      setStatus(`Extracted ${indices.length} page(s) into "${outName}" (${formatBytes(extractedBytes.byteLength)}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRotate = async () => {
    setError(null);
    setStatus(null);
    if (!selectedPdf) {
      setError('Select a PDF document first.');
      return;
    }
    setBusy(true);
    try {
      const targetIndices = rotateRange.trim()
        ? parsePageRange(rotateRange, selectedPdf.info.pageCount)
        : undefined;
      if (rotateRange.trim() && (!targetIndices || targetIndices.length === 0)) {
        throw new Error(`No valid pages found in range "${rotateRange}".`);
      }
      const rotatedBytes = await rotatePdfPages(selectedPdf.bytes, rotateAngle, targetIndices);
      const outName = `${getBaseName(selectedPdf.name)}_rotated_${rotateAngle}.pdf`;
      downloadBlob(new Blob([rotatedBytes.slice()], { type: 'application/pdf' }), outName);
      await logHistory(outName, `Rotated ${rotateAngle}°`, rotatedBytes.byteLength);
      setStatus(`Rotated pages by ${rotateAngle}° and downloaded "${outName}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rotation failed.');
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ id: PdfTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'inspect', label: 'Inspect Info', icon: FileText },
    { id: 'merge', label: 'Merge PDFs', icon: Layers },
    { id: 'split', label: 'Split Pages', icon: Scissors },
    { id: 'extract', label: 'Extract Range', icon: FilePlus2 },
    { id: 'rotate', label: 'Rotate Pages', icon: RotateCw },
  ];

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            ARYAN PDF Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Inspect, merge, split, extract, and rotate PDF files privately inside your browser. Zero uploads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="hidden"
            onChange={(e) => handleUploadFiles(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open PDF Files</span>
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Generate Sample PDF</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 w-fit">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1A2540] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </div>
      )}
      {status && (
        <div
          role="status"
          className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {status}
        </div>
      )}

      {files.length === 0 ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleUploadFiles(e.dataTransfer.files);
          }}
          className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] p-12 text-center hover:border-blue-500/70 transition-colors"
        >
          <FileText className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            No PDF documents loaded
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Drag and drop PDF files here, browse from your device, or generate a 3-page sample PDF offline to test every tool right away.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Choose PDF from Device
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Load Sample PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* File Queue */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Loaded Documents ({files.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setSelectedId(null);
                  setStatus(null);
                  setError(null);
                }}
                className="text-xs text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
              >
                Clear All
              </button>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {files.map((item, idx) => {
                const isSelected = selectedPdf?.id === item.id;
                return (
                  <li
                    key={item.id}
                    className={`py-3 flex items-center justify-between gap-2 ${
                      isSelected ? 'text-blue-700 dark:text-blue-300' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="text-sm font-medium truncate text-slate-900 dark:text-white">
                        {idx + 1}. {item.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {item.info.pageCount} pages · {formatBytes(item.info.fileSize)}
                        {isSelected ? ' · Selected' : ''}
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveFile(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${item.name} up`}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveFile(idx, 1)}
                        disabled={idx === files.length - 1}
                        aria-label={`Move ${item.name} down`}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFile(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Active Action Panel */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
            {tab === 'inspect' && selectedPdf && (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {selectedPdf.info.fileName}
                    </h2>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {selectedPdf.info.pageCount} pages · {formatBytes(selectedPdf.info.fileSize)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadBlob(
                        new Blob([selectedPdf.bytes.slice()], { type: 'application/pdf' }),
                        selectedPdf.name
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Copy</span>
                  </button>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm border-t border-slate-100 dark:border-slate-800 pt-4">
                  {[
                    ['Title', selectedPdf.info.title],
                    ['Author', selectedPdf.info.author],
                    ['Subject', selectedPdf.info.subject],
                    ['Creator', selectedPdf.info.creator],
                    ['Producer', selectedPdf.info.producer],
                    ['Created', selectedPdf.info.creationDate],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-xs text-slate-500 dark:text-slate-400">{k}</dt>
                      <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100 truncate">
                        {v}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                    Page Dimensions & Rotation
                  </h3>
                  <div className="max-h-48 overflow-y-auto">
                    <table className="w-full text-xs">
                      <thead className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-1.5 pr-4">Page</th>
                          <th className="py-1.5 pr-4">Width (pt)</th>
                          <th className="py-1.5 pr-4">Height (pt)</th>
                          <th className="py-1.5">Rotation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 tabular-nums font-mono">
                        {selectedPdf.info.dimensions.map((d) => (
                          <tr key={d.page}>
                            <td className="py-1.5 pr-4">{d.page}</td>
                            <td className="py-1.5 pr-4">{d.widthPt}</td>
                            <td className="py-1.5 pr-4">{d.heightPt}</td>
                            <td className="py-1.5">{d.rotation}°</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === 'merge' && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Merge Loaded PDFs
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Combines all {files.length} loaded documents in the exact order shown on the left. Use the up/down arrows to reorder before merging.
                </p>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Total pages in output:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {files.reduce((sum, f) => sum + f.info.pageCount, 0)}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={handleMerge}
                  disabled={busy || files.length < 2}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>{busy ? 'Merging...' : 'Merge & Download PDF'}</span>
                </button>
                {files.length < 2 && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    Load at least one more PDF (or click Generate Sample PDF) to enable merging.
                  </p>
                )}
              </div>
            )}

            {tab === 'split' && selectedPdf && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Split PDF into Individual Pages
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Splits <strong>{selectedPdf.name}</strong> ({selectedPdf.info.pageCount} pages) into individual single-page PDFs bundled inside one compressed ZIP archive.
                </p>
                <button
                  type="button"
                  onClick={handleSplit}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Scissors className="h-4 w-4" />
                  <span>{busy ? 'Splitting...' : `Split All ${selectedPdf.info.pageCount} Pages (ZIP)`}</span>
                </button>
              </div>
            )}

            {tab === 'extract' && selectedPdf && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Extract Specific Pages
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Selected document: <strong>{selectedPdf.name}</strong> (1 to {selectedPdf.info.pageCount}).
                </p>
                <div>
                  <label
                    htmlFor="extract-range-input"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Page Range (comma-separated, e.g. 1-2, 4)
                  </label>
                  <input
                    id="extract-range-input"
                    type="text"
                    value={extractRange}
                    onChange={(e) => setExtractRange(e.target.value)}
                    placeholder="1-2, 3"
                    className="w-full max-w-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleExtract}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>{busy ? 'Extracting...' : 'Extract & Download PDF'}</span>
                </button>
              </div>
            )}

            {tab === 'rotate' && selectedPdf && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Rotate Pages
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Rotate all pages or a specific page range of <strong>{selectedPdf.name}</strong>.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Clockwise Rotation
                    </span>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 w-fit">
                      {([90, 180, 270] as const).map((deg) => (
                        <button
                          key={deg}
                          type="button"
                          onClick={() => setRotateAngle(deg)}
                          className={`rounded-md px-3 py-1.5 text-xs font-mono font-medium transition-colors ${
                            rotateAngle === deg
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-700 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {deg}°
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="rotate-range-input"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Pages (leave blank for all)
                    </label>
                    <input
                      id="rotate-range-input"
                      type="text"
                      value={rotateRange}
                      onChange={(e) => setRotateRange(e.target.value)}
                      placeholder="All pages"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white font-mono focus-visible:outline-2 focus-visible:outline-blue-500"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRotate}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <RotateCw className="h-4 w-4" />
                  <span>{busy ? 'Rotating...' : `Rotate ${rotateAngle}° & Download`}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
