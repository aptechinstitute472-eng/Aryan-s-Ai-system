import React, { useRef, useState } from 'react';
import {
  Archive,
  ArrowRightLeft,
  Download,
  FileSearch,
  FolderArchive,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  compressFilesToZip,
  computeRenamedFilename,
  convertFileClientSide,
  getSupportedTargetsForFile,
  inspectFile,
  type FileInspection,
  type RenameRule,
  type SupportedConversionTarget,
} from '../lib/fileUtils';
import { addFileHistory } from '../lib/db';
import { downloadBlob, formatBytes, generateId } from '../lib/utils';

type FileTab = 'inspect' | 'rename' | 'convert' | 'compress';

interface FileToolsProps {
  onDataChange: () => void;
}

export const FileTools: React.FC<FileToolsProps> = ({ onDataChange }) => {
  const [tab, setTab] = useState<FileTab>('inspect');
  const [files, setFiles] = useState<File[]>([]);
  const [inspection, setInspection] = useState<FileInspection | null>(null);
  const [renameRule, setRenameRule] = useState<RenameRule>({
    prefix: '',
    suffix: '',
    find: '',
    replaceWith: '',
    lowercase: false,
    addSequence: true,
  });
  const [selectedConvertIdx, setSelectedConvertIdx] = useState(0);
  const [selectedTarget, setSelectedTarget] = useState<SupportedConversionTarget | ''>('');
  const [quality, setQuality] = useState(0.9);
  const [zipLevel, setZipLevel] = useState<1 | 6 | 9>(6);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const convertFile = files[selectedConvertIdx] ?? files[0] ?? null;
  const supportedTargets = convertFile ? getSupportedTargetsForFile(convertFile) : [];
  const activeTarget = supportedTargets.some((t) => t.target === selectedTarget)
    ? (selectedTarget as SupportedConversionTarget)
    : supportedTargets[0]?.target ?? '';

  const logHistory = async (name: string, action: string, sizeBytes: number) => {
    await addFileHistory({
      id: generateId('file'),
      name,
      module: 'file-tools',
      action,
      sizeBytes,
      createdAt: new Date().toISOString(),
    }).catch(() => {});
    onDataChange();
  };

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setStatus(null);
    const arr = Array.from(fileList);
    setFiles((prev) => [...prev, ...arr]);
    try {
      const info = await inspectFile(arr[0]);
      setInspection(info);
      setStatus(`Added ${arr.length} file(s) for local processing.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not inspect file.');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleInspectPick = async (file: File) => {
    setError(null);
    try {
      setInspection(await inspectFile(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inspection failed.');
    }
  };

  const handleBatchRenameZip = async () => {
    if (files.length === 0) return;
    setError(null);
    setStatus(null);
    setBusy(true);
    try {
      const entries = files.map((file, idx) => ({
        file,
        outputName: computeRenamedFilename(file.name, renameRule, idx),
      }));
      const res = await compressFilesToZip(entries, 6);
      const outName = 'aryan-ai-renamed-files.zip';
      downloadBlob(res.blob, outName);
      await logHistory(outName, `Renamed & packaged ${files.length} files`, res.compressedBytes);
      setStatus(`Packaged ${files.length} renamed file(s) into "${outName}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Renaming export failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleConvert = async () => {
    if (!convertFile) return;
    if (!activeTarget) {
      setError('This file format does not have a supported local conversion target.');
      return;
    }
    setError(null);
    setStatus(null);
    setBusy(true);
    try {
      const res = await convertFileClientSide(convertFile, activeTarget, quality);
      downloadBlob(res.blob, res.outputName);
      await logHistory(res.outputName, `Converted to ${res.targetMime}`, res.blob.size);
      setStatus(
        `Converted "${convertFile.name}" to "${res.outputName}" (${formatBytes(res.blob.size)}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompress = async () => {
    if (files.length === 0) return;
    setError(null);
    setStatus(null);
    setBusy(true);
    try {
      const res = await compressFilesToZip(
        files.map((file) => ({ file })),
        zipLevel
      );
      const outName = 'aryan-ai-archive.zip';
      downloadBlob(res.blob, outName);
      await logHistory(outName, `Compressed ${files.length} file(s)`, res.compressedBytes);
      setStatus(
        `Created "${outName}": ${formatBytes(res.originalTotalBytes)} → ${formatBytes(
          res.compressedBytes
        )} (${res.ratioPercent >= 0 ? `${res.ratioPercent}% smaller` : 'already compressed'}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Compression failed.');
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ id: FileTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'inspect', label: 'File Inspector', icon: FileSearch },
    { id: 'rename', label: 'Batch Rename', icon: Tag },
    { id: 'convert', label: 'Format Converter', icon: ArrowRightLeft },
    { id: 'compress', label: 'ZIP Compress', icon: Archive },
  ];

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            ARYAN File Tools
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Inspect file metadata and SHA-256 hashes, batch rename into organized ZIPs, convert supported formats, and compress files offline.
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleUpload(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Files</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 w-fit">
        {tabs.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1A2540] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      )}
      {status && (
        <div role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          {status}
        </div>
      )}

      {files.length === 0 ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleUpload(e.dataTransfer.files);
          }}
          className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] p-12 text-center hover:border-blue-500/70 transition-colors"
        >
          <FolderArchive className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            No files selected
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
            Drag and drop files here or browse from your device. Supported local conversions: PNG/JPEG/WebP images, JSON ↔ CSV, and Text/Markdown → HTML.
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-6 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Choose Files from Device
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Selected Files ({files.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setInspection(null);
                }}
                className="text-xs text-slate-500 hover:text-red-600 dark:text-slate-400"
              >
                Clear
              </button>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {files.map((file, idx) => (
                <li key={`${file.name}-${idx}`} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedConvertIdx(idx);
                      handleInspectPick(file);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="text-sm font-medium truncate text-slate-900 dark:text-white">
                      {file.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatBytes(file.size)} · {file.type || 'binary'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={`Remove ${file.name}`}
                    className="rounded p-1 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6">
            {tab === 'inspect' && inspection && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  File Metadata & Integrity Checksum
                </h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Filename</dt>
                    <dd className="mt-0.5 font-medium break-all">{inspection.name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Extension · MIME</dt>
                    <dd className="mt-0.5 font-mono text-xs">
                      .{inspection.extension} · {inspection.mimeType}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Size</dt>
                    <dd className="mt-0.5 font-mono tabular-nums">
                      {formatBytes(inspection.sizeBytes)} ({inspection.sizeBytes.toLocaleString()} bytes)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Last Modified</dt>
                    <dd className="mt-0.5 text-sm">{inspection.lastModified}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500 dark:text-slate-400">SHA-256 Checksum</dt>
                    <dd className="mt-1 font-mono text-xs break-all rounded-lg bg-slate-50 dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800">
                      {inspection.sha256}
                    </dd>
                  </div>
                </dl>

                {inspection.previewText !== undefined && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                      Text Preview (first 2,000 bytes)
                    </div>
                    <pre className="max-h-56 overflow-auto rounded-lg bg-slate-50 dark:bg-slate-900 p-3 text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words border border-slate-200 dark:border-slate-800">
                      {inspection.previewText}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {tab === 'rename' && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Batch File Renamer & Organizer
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="block">
                    <span className="text-slate-600 dark:text-slate-300">Prefix</span>
                    <input
                      type="text"
                      value={renameRule.prefix}
                      onChange={(e) => setRenameRule((r) => ({ ...r, prefix: e.target.value }))}
                      placeholder="project_"
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-600 dark:text-slate-300">Suffix</span>
                    <input
                      type="text"
                      value={renameRule.suffix}
                      onChange={(e) => setRenameRule((r) => ({ ...r, suffix: e.target.value }))}
                      placeholder="_final"
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-600 dark:text-slate-300">Find Text</span>
                    <input
                      type="text"
                      value={renameRule.find}
                      onChange={(e) => setRenameRule((r) => ({ ...r, find: e.target.value }))}
                      placeholder="old text"
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-600 dark:text-slate-300">Replace With</span>
                    <input
                      type="text"
                      value={renameRule.replaceWith}
                      onChange={(e) => setRenameRule((r) => ({ ...r, replaceWith: e.target.value }))}
                      placeholder="new text"
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-5 text-xs text-slate-700 dark:text-slate-300">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={renameRule.lowercase}
                      onChange={(e) => setRenameRule((r) => ({ ...r, lowercase: e.target.checked }))}
                    />
                    <span>Lowercase & replace spaces with hyphens</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={renameRule.addSequence}
                      onChange={(e) => setRenameRule((r) => ({ ...r, addSequence: e.target.checked }))}
                    />
                    <span>Append sequence number (_001, _002...)</span>
                  </label>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Live Preview
                  </div>
                  <ul className="space-y-1.5 text-xs font-mono max-h-44 overflow-y-auto">
                    {files.map((f, idx) => (
                      <li key={idx} className="flex flex-wrap items-center gap-2">
                        <span className="text-slate-500 truncate max-w-[40%]">{f.name}</span>
                        <span aria-hidden="true" className="text-slate-400">→</span>
                        <span className="text-blue-600 dark:text-blue-400 font-medium">
                          {computeRenamedFilename(f.name, renameRule, idx)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={handleBatchRenameZip}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>{busy ? 'Packaging...' : 'Download Renamed Files (ZIP)'}</span>
                </button>
              </div>
            )}

            {tab === 'convert' && convertFile && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Honest Local Format Converter
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verified offline conversions: Images (PNG, JPEG, WebP) · Data (JSON ↔ CSV) · Text/Markdown (→ HTML or TXT). Unsupported formats (such as DOCX or MP4) are never faked.
                </p>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Selected File</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {convertFile.name}
                  </div>
                </div>

                {supportedTargets.length === 0 ? (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    Local conversion is not supported for <strong>{convertFile.name}</strong>. Use the ZIP Compress tab to archive it, or upload a PNG, JPEG, WebP, JSON, CSV, TXT, or Markdown file.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Target Format
                        </label>
                        <select
                          value={activeTarget}
                          onChange={(e) =>
                            setSelectedTarget(e.target.value as SupportedConversionTarget)
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                        >
                          {supportedTargets.map((t) => (
                            <option key={t.target} value={t.target}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {activeTarget === 'image/jpeg' || activeTarget === 'image/webp' ? (
                        <div>
                          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 tabular-nums">
                            Image Quality ({Math.round(quality * 100)}%)
                          </label>
                          <input
                            type="range"
                            min={0.4}
                            max={1}
                            step={0.05}
                            value={quality}
                            onChange={(e) => setQuality(Number(e.target.value))}
                            className="w-full mt-2"
                          />
                        </div>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={handleConvert}
                      disabled={busy}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      <ArrowRightLeft className="h-4 w-4" />
                      <span>{busy ? 'Converting...' : 'Convert & Download'}</span>
                    </button>
                  </>
                )}
              </div>
            )}

            {tab === 'compress' && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  ZIP Archive Compression (DEFLATE)
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Bundles all {files.length} selected file(s) ({formatBytes(files.reduce((s, f) => s + f.size, 0))} total) into a standard ZIP archive locally.
                </p>

                <div>
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Compression Level
                  </span>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 w-fit">
                    {(
                      [
                        { v: 1, label: 'Fast (1)' },
                        { v: 6, label: 'Balanced (6)' },
                        { v: 9, label: 'Maximum (9)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setZipLevel(opt.v)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                          zipLevel === opt.v
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-700 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCompress}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Archive className="h-4 w-4" />
                  <span>{busy ? 'Compressing...' : 'Compress & Download ZIP'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
