import React, { useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CopyCheck,
  Download,
  Eraser,
  FileSpreadsheet,
  Search,
  Sparkles,
  Table2,
  Upload,
} from 'lucide-react';
import {
  SAMPLE_DATASET,
  auditDataset,
  cleanWhitespaceRows,
  datasetToCsvString,
  datasetToExcelBlob,
  fillEmptyCells,
  isCellEmpty,
  parseSpreadsheetFile,
  removeDuplicateRows,
  standardizeTextColumn,
  type Dataset,
} from '../lib/dataUtils';
import { addFileHistory } from '../lib/db';
import { downloadBlob, downloadText, generateId, getBaseName } from '../lib/utils';

type DataTab = 'table' | 'validation' | 'charts';

interface DataStudioProps {
  compactTables: boolean;
  onDataChange: () => void;
}

export const DataStudio: React.FC<DataStudioProps> = ({ compactTables, onDataChange }) => {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [tab, setTab] = useState<DataTab>('table');
  const [search, setSearch] = useState('');
  const [selectedCol, setSelectedCol] = useState('');
  const [caseMode, setCaseMode] = useState<'title' | 'upper' | 'lower'>('title');
  const [fillValue, setFillValue] = useState('N/A');
  const [chartCol, setChartCol] = useState('');
  const [metricCol, setMetricCol] = useState('');
  const [chartType, setChartType] = useState<'bar' | 'pie'>('bar');
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const audit = useMemo(() => (dataset ? auditDataset(dataset) : null), [dataset]);

  const numericColumns = useMemo(
    () => (audit ? audit.columns.filter((c) => c.inferredType === 'number').map((c) => c.column) : []),
    [audit]
  );

  const categoryColumns = useMemo(
    () =>
      audit
        ? audit.columns
            .filter((c) => c.inferredType === 'text' || c.inferredType === 'mixed')
            .map((c) => c.column)
        : [],
    [audit]
  );

  const filteredRows = useMemo(() => {
    if (!dataset) return [];
    const q = search.trim().toLowerCase();
    return dataset.rows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => {
        if (!q) return true;
        return dataset.columns.some((col) =>
          String(row[col] ?? '')
            .toLowerCase()
            .includes(q)
        );
      });
  }, [dataset, search]);

  const chartData = useMemo(() => {
    if (!dataset) return [];
    const groupKey = chartCol || categoryColumns[0] || dataset.columns[0];
    const valueKey = metricCol || numericColumns[0] || '';
    if (!groupKey) return [];

    const map = new Map<string, number>();
    for (const row of dataset.rows) {
      const k = isCellEmpty(row[groupKey]) ? '(Empty)' : String(row[groupKey]).trim();
      if (valueKey) {
        const rawNum = Number(String(row[valueKey] ?? 0).replace(/,/g, ''));
        map.set(k, (map.get(k) ?? 0) + (Number.isFinite(rawNum) ? rawNum : 0));
      } else {
        map.set(k, (map.get(k) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 12);
  }, [dataset, chartCol, metricCol, categoryColumns, numericColumns]);

  const loadDataset = (ds: Dataset, notice: string) => {
    setDataset(ds);
    setSelectedCol(ds.columns[0] || '');
    setChartCol(ds.columns[2] || ds.columns[0] || '');
    setMetricCol('');
    setSearch('');
    setError(null);
    setStatus(notice);
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setStatus(null);
    setBusy(true);
    try {
      const ds = await parseSpreadsheetFile(file);
      loadDataset(ds, `Imported "${ds.fileName}" (${ds.rows.length} rows, ${ds.columns.length} columns) locally.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse the selected spreadsheet.');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleTrimWhitespace = () => {
    if (!dataset) return;
    const before = audit?.whitespaceIssues ?? 0;
    setDataset(cleanWhitespaceRows(dataset));
    setStatus(`Cleaned whitespace across ${before} cell(s).`);
  };

  const handleDeduplicate = () => {
    if (!dataset) return;
    const res = removeDuplicateRows(dataset);
    setDataset(res.dataset);
    setStatus(`Removed ${res.removed} duplicate row(s).`);
  };

  const handleStandardize = () => {
    if (!dataset || !selectedCol) return;
    setDataset(standardizeTextColumn(dataset, selectedCol, caseMode));
    setStatus(`Standardized column "${selectedCol}" to ${caseMode} case.`);
  };

  const handleFillEmpties = () => {
    if (!dataset) return;
    const count = audit?.emptyCellCount ?? 0;
    setDataset(fillEmptyCells(dataset, fillValue));
    setStatus(`Filled ${count} empty cell(s) with "${fillValue}".`);
  };

  const handleExportCsv = async () => {
    if (!dataset) return;
    const csv = datasetToCsvString(dataset);
    const outName = `${getBaseName(dataset.fileName)}_cleaned.csv`;
    downloadText(csv, outName, 'text/csv;charset=utf-8');
    await addFileHistory({
      id: generateId('csv'),
      name: outName,
      module: 'data-studio',
      action: `Exported ${dataset.rows.length} rows (CSV)`,
      sizeBytes: new Blob([csv]).size,
      createdAt: new Date().toISOString(),
    }).catch(() => {});
    onDataChange();
    setStatus(`Exported cleaned CSV "${outName}".`);
  };

  const handleExportExcel = async () => {
    if (!dataset) return;
    const blob = datasetToExcelBlob(dataset);
    const outName = `${getBaseName(dataset.fileName)}_cleaned.xlsx`;
    downloadBlob(blob, outName);
    await addFileHistory({
      id: generateId('xlsx'),
      name: outName,
      module: 'data-studio',
      action: `Exported ${dataset.rows.length} rows (Excel)`,
      sizeBytes: blob.size,
      createdAt: new Date().toISOString(),
    }).catch(() => {});
    onDataChange();
    setStatus(`Exported cleaned Excel workbook "${outName}".`);
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            ARYAN Data Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Import CSV or Excel sheets, audit quality, clean whitespace and duplicates, visualize trends, and export safely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="hidden"
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import CSV / Excel</span>
          </button>
          <button
            type="button"
            onClick={() =>
              loadDataset(
                structuredClone(SAMPLE_DATASET),
                'Loaded sample sales dataset with deliberate duplicates, whitespace, empty cells, and an invalid email.'
              )
            }
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111A2E] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Load Sample Dataset</span>
          </button>
        </div>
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

      {!dataset || !audit ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFileUpload(e.dataTransfer.files?.[0]);
          }}
          className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] p-12 text-center hover:border-blue-500/70 transition-colors"
        >
          <Table2 className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            No spreadsheet imported yet
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Drag and drop a local .csv, .xlsx, or .xls file here—or load the sample dataset to explore cleaning, validation, and chart tools.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Choose Spreadsheet
            </button>
            <button
              type="button"
              onClick={() =>
                loadDataset(
                  structuredClone(SAMPLE_DATASET),
                  'Loaded sample sales dataset for interactive cleaning.'
                )
              }
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Load Sample Data
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Summary Audit Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Rows · Columns</div>
              <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {audit.totalRows} · {audit.totalColumns}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Empty Cells</div>
              <div className={`mt-1 text-xl font-semibold tabular-nums ${audit.emptyCellCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {audit.emptyCellCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Duplicate Rows</div>
              <div className={`mt-1 text-xl font-semibold tabular-nums ${audit.duplicateRowCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {audit.duplicateRowCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Whitespace Issues</div>
              <div className={`mt-1 text-xl font-semibold tabular-nums ${audit.whitespaceIssues > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {audit.whitespaceIssues}
              </div>
            </div>
          </div>

          {/* Cleaning Toolbar */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTrimWhitespace}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Sparkles className="h-3.5 w-3.5 text-blue-500" />
                  <span>Clean Whitespace</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeduplicate}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <CopyCheck className="h-3.5 w-3.5 text-blue-500" />
                  <span>Remove Duplicates</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Excel (.xlsx)</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Column to standardize"
                  value={selectedCol}
                  onChange={(e) => setSelectedCol(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  {dataset.columns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Text casing mode"
                  value={caseMode}
                  onChange={(e) => setCaseMode(e.target.value as 'title' | 'upper' | 'lower')}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="title">Title Case</option>
                  <option value="upper">UPPERCASE</option>
                  <option value="lower">lowercase</option>
                </select>
                <button
                  type="button"
                  onClick={handleStandardize}
                  className="rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Standardize Text
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  aria-label="Replacement value for empty cells"
                  value={fillValue}
                  onChange={(e) => setFillValue(e.target.value)}
                  className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleFillEmpties}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <Eraser className="h-3 w-3" />
                  <span>Fill Empty Cells</span>
                </button>
              </div>
            </div>
          </div>

          {/* Sub-view Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 w-fit">
              {(
                [
                  { id: 'table', label: 'Data Table', icon: Table2 },
                  { id: 'validation', label: 'Summary & Validation', icon: CopyCheck },
                  { id: 'charts', label: 'Charts', icon: BarChart3 },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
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

            {tab === 'table' && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter rows..."
                  aria-label="Filter spreadsheet rows"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111A2E] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus-visible:outline-2 focus-visible:outline-blue-500"
                />
              </div>
            )}
          </div>

          {tab === 'table' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-hidden">
              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-[#0E1628] border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2.5 w-10">#</th>
                      {dataset.columns.map((col) => (
                        <th key={col} className="px-3 py-2.5 whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs tabular-nums">
                    {filteredRows.slice(0, 200).map(({ row, idx }) => {
                      const isDup = audit.duplicateIndices.has(idx);
                      return (
                        <tr
                          key={idx}
                          className={
                            isDup
                              ? 'bg-amber-50/70 dark:bg-amber-950/25'
                              : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                          }
                        >
                          <td
                            className={`${compactTables ? 'px-3 py-1.5' : 'px-3 py-2.5'} font-mono text-slate-400`}
                          >
                            {idx + 1}
                            {isDup ? ' *' : ''}
                          </td>
                          {dataset.columns.map((col) => {
                            const val = row[col];
                            const empty = isCellEmpty(val);
                            const hasExtraSpace =
                              typeof val === 'string' && (val !== val.trim() || /\s{2,}/.test(val));
                            return (
                              <td
                                key={col}
                                className={`${compactTables ? 'px-3 py-1.5' : 'px-3 py-2.5'} whitespace-nowrap ${
                                  empty
                                    ? 'text-red-600 dark:text-red-400 italic'
                                    : hasExtraSpace
                                    ? 'text-amber-700 dark:text-amber-300'
                                    : 'text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {empty ? '(empty)' : String(val)}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Showing {Math.min(filteredRows.length, 200)} of {filteredRows.length} rows
                </span>
                <span>* Marks duplicate row · Italic red marks empty cell</span>
              </div>
            </div>
          )}

          {tab === 'validation' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 dark:bg-[#0E1628] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-3">Column</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Non-empty</th>
                    <th className="px-4 py-3 text-right">Empty</th>
                    <th className="px-4 py-3 text-right">Unique</th>
                    <th className="px-4 py-3">Notes / Statistics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 tabular-nums">
                  {audit.columns.map((c) => (
                    <tr key={c.column}>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {c.column}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {c.inferredType}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">{c.nonEmpty}</td>
                      <td
                        className={`px-4 py-3 text-right font-mono ${
                          c.empty > 0 ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''
                        }`}
                      >
                        {c.empty}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">{c.unique}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {c.inferredType === 'number' && c.min !== undefined && c.max !== undefined && c.mean !== undefined
                          ? `Min ${c.min.toFixed(1)} · Max ${c.max.toFixed(1)} · Avg ${c.mean.toFixed(1)}`
                          : c.invalidEmails !== undefined
                          ? c.invalidEmails > 0
                            ? `${c.invalidEmails} invalid email format(s)`
                            : 'All non-empty emails valid'
                          : c.empty > 0
                          ? `${c.empty} missing value(s)`
                          : 'Healthy'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'charts' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Group By Column
                  </label>
                  <select
                    value={chartCol || categoryColumns[0] || dataset.columns[0]}
                    onChange={(e) => setChartCol(e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                  >
                    {dataset.columns.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Value (Sum or Count)
                  </label>
                  <select
                    value={metricCol}
                    onChange={(e) => setMetricCol(e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="">Row Count</option>
                    {numericColumns.map((c) => (
                      <option key={c} value={c}>
                        Sum of {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Chart Type
                  </label>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900">
                    {(['bar', 'pie'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setChartType(t)}
                        className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                          chartType === t
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'bar' ? (
                    <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: '#94A3B8' }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          border: '1px solid #334155',
                          borderRadius: '8px',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="value" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  ) : (
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={110}
                        label={({ name, percent }) =>
                          `${String(name ?? '')} (${Math.round((percent ?? 0) * 100)}%)`
                        }
                      >
                        {chartData.map((entry, idx) => {
                          const palette = ['#3B82F6', '#0EA5E9', '#6366F1', '#14B8A6', '#F59E0B', '#64748B'];
                          return <Cell key={entry.name} fill={palette[idx % palette.length]} />;
                        })}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          border: '1px solid #334155',
                          borderRadius: '8px',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
