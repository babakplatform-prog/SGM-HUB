import React, {useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ShieldAlert,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type {Member, SupportGroup} from '../types';
import {
  downloadCsvErrorReport,
  downloadCsvSampleTemplate,
  validateCsvImport,
  type CsvValidationSummary,
} from '../services/csvImport';
import {bulkRegisterMembers, type BulkImportResult} from '../services/memberService';

interface CsvImportModalProps {
  open: boolean;
  group: SupportGroup;
  referralCode: string;
  existingMembers: Member[];
  positions: string[];
  onClose: () => void;
  onImported: (result: BulkImportResult) => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type PreviewFilter = 'all' | 'importable' | 'errors';

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  open,
  group,
  referralCode,
  existingMembers,
  positions,
  onClose,
  onImported,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [summary, setSummary] = useState<CsvValidationSummary | null>(null);
  const [filter, setFilter] = useState<PreviewFilter>('all');
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<BulkImportResult | null>(null);

  const importableRows = useMemo(
    () =>
      summary
        ? summary.rows.filter((r) => r.state === 'valid' || r.state === 'flagged')
        : [],
    [summary],
  );

  const visibleRows = useMemo(() => {
    if (!summary) return [];
    if (filter === 'importable') {
      return summary.rows.filter((r) => r.state === 'valid' || r.state === 'flagged');
    }
    if (filter === 'errors') {
      return summary.rows.filter((r) => r.state === 'error');
    }
    return summary.rows;
  }, [summary, filter]);

  const resetState = () => {
    setFileName('');
    setSummary(null);
    setFilter('all');
    setImportResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    if (isImporting) return;
    resetState();
    onClose();
  };

  const processFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      onToast('error', 'Please select a valid .csv spreadsheet file.');
      return;
    }

    try {
      const text = await file.text();
      setFileName(file.name);
      setImportResult(null);
      const validation = validateCsvImport({
        csvText: text,
        group,
        existingMembers,
        allowedPositions: positions,
      });
      setSummary(validation);
      setFilter(validation.errorCount > 0 && validation.validCount + validation.flaggedCount === 0 ? 'errors' : 'all');
    } catch {
      onToast('error', 'Could not read the selected CSV file.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleConfirmImport = async () => {
    if (importableRows.length === 0) return;
    setIsImporting(true);
    try {
      const result = await bulkRegisterMembers({
        groupId: group.id,
        referredByCode: referralCode,
        entries: importableRows.map((row) => ({
          fullName: row.raw.fullName,
          phone: row.normalizedPhone,
          voterVin: row.normalizedVin,
          ward: row.resolvedWard,
          position: row.resolvedPosition,
          residentialAddress: row.raw.residentialAddress,
          email: row.raw.email,
        })),
      });
      setImportResult(result);
      await onImported(result);
      onToast(
        result.imported.length > 0 ? 'success' : 'info',
        `Bulk CSV import complete: ${result.imported.length} member(s) registered.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bulk CSV import failed.';
      onToast('error', msg);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="csv-import-title"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-2 sm:p-5 overflow-y-auto"
        >
          <motion.div
            initial={{opacity: 0, y: 24, scale: 0.97}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 18, scale: 0.97}}
            transition={{duration: 0.22}}
            className="w-full max-w-4xl rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[92dvh] flex flex-col"
          >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FFF7ED] dark:bg-orange-950/50 border border-[#FED7AA] dark:border-orange-800/70 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-[#F97316]" />
            </div>
            <div className="min-w-0">
              <h3
                id="csv-import-title"
                className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white truncate"
              >
                Bulk CSV Member Import
              </h3>
              <p className="text-xs text-[#475569] dark:text-slate-400 truncate">
                {group.name} ({group.acronym}) · Compulsory VIN format &amp; anti-duplication checks active
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isImporting}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close bulk import modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {importResult ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                      {importResult.imported.length} Member{importResult.imported.length === 1 ? '' : 's'} Registered
                    </h4>
                    <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 mt-0.5">
                      Unique <span className="font-mono-id">KW-SGM</span> IDs have been assigned under{' '}
                      <strong>{group.name}</strong>.
                      {importResult.skipped.length > 0 &&
                        ` ${importResult.skipped.length} row(s) were skipped during final verification.`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetState}
                  className="min-h-[40px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#0F172A] dark:text-white shrink-0"
                >
                  Import Another CSV
                </button>
              </div>

              {importResult.imported.length > 0 && (
                <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-950 border-b border-[#E2E8F0] dark:border-slate-800 text-xs font-bold text-[#0F172A] dark:text-white">
                    Newly Issued Membership IDs
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {importResult.imported.map((m) => (
                      <div
                        key={m.id}
                        className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#0F172A] dark:text-white">{m.fullName}</span>
                          <span className="text-[#475569] dark:text-slate-400 ml-2">
                            {m.ward} · {m.position}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-id font-bold text-[#EA580C] dark:text-[#FB923C]">
                            {m.membershipId}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                              m.verificationStatus === 'Flagged Duplicate'
                                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                : 'bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A] dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                            }`}
                          >
                            {m.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Template & Upload Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#FED7AA] dark:border-orange-900/60 bg-[#FFF7ED]/70 dark:bg-orange-950/30 p-4">
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-[#0F172A] dark:text-white">
                    Required Columns: <span className="text-[#EA580C] dark:text-[#FB923C]">Full Name, Phone Number, Voter VIN</span>
                  </div>
                  <p className="text-[#475569] dark:text-slate-300">
                    Optional columns: <strong>Ward</strong>, <strong>Position</strong>,{' '}
                    <strong>Residential Address</strong>, <strong>Email</strong>. Every VIN is checked for 10–20 character alphanumeric formatting, intra-file duplicates, and global multi-group conflicts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadCsvSampleTemplate(group)}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FED7AA] dark:border-orange-700 bg-white dark:bg-slate-900 hover:bg-orange-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-[#0F172A] dark:text-white shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>Download Sample CSV</span>
                </button>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                  isDragging
                    ? 'border-[#F97316] bg-[#FFF7ED]/70 dark:bg-orange-950/30'
                    : 'border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="coordinator-csv-upload"
                />
                <div className="flex flex-col items-center gap-2.5">
                  <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center shadow-xs">
                    <Upload className="w-5 h-5 text-[#F97316]" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      {fileName ? `Loaded: ${fileName}` : 'Drop your group member CSV file here'}
                    </p>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      Supports UTF-8 CSV exports from Excel, Google Sheets, or ward registers
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <label
                      htmlFor="coordinator-csv-upload"
                      className="cursor-pointer min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-[#0F172A] dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold px-4 py-2"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{fileName ? 'Choose Different CSV' : 'Select CSV File'}</span>
                    </label>
                    {fileName && (
                      <button
                        type="button"
                        onClick={resetState}
                        className="min-h-[40px] px-3.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#475569] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900"
                      >
                        Clear File
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Validation Error on Headers */}
              {summary?.headerError && (
                <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4 flex items-start gap-3 text-xs sm:text-sm text-[#DC2626] dark:text-red-300">
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">CSV Header Validation Failed</div>
                    <div className="mt-0.5">{summary.headerError}</div>
                  </div>
                </div>
              )}

              {/* Validation Summary & Preview Table */}
              {summary && !summary.headerError && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5">
                      <div className="text-[11px] font-medium text-[#475569] dark:text-slate-400">
                        Total Rows
                      </div>
                      <div className="font-display text-xl font-extrabold text-[#0F172A] dark:text-white mt-0.5 tabular-nums">
                        {summary.totalRows}
                      </div>
                    </div>
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5">
                      <div className="text-[11px] font-medium text-[#16A34A] dark:text-emerald-400">
                        Valid &amp; Ready
                      </div>
                      <div className="font-display text-xl font-extrabold text-[#16A34A] dark:text-emerald-400 mt-0.5 tabular-nums">
                        {summary.validCount}
                      </div>
                    </div>
                    <div className="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/50 dark:bg-amber-950/20 p-3.5">
                      <div className="text-[11px] font-medium text-[#D97706] dark:text-amber-400">
                        Flagged Review
                      </div>
                      <div className="font-display text-xl font-extrabold text-[#D97706] dark:text-amber-400 mt-0.5 tabular-nums">
                        {summary.flaggedCount}
                      </div>
                    </div>
                    <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50/50 dark:bg-red-950/20 p-3.5">
                      <div className="text-[11px] font-medium text-[#DC2626] dark:text-red-400">
                        Invalid / Duplicate
                      </div>
                      <div className="font-display text-xl font-extrabold text-[#DC2626] dark:text-red-400 mt-0.5 tabular-nums">
                        {summary.errorCount}
                      </div>
                    </div>
                  </div>

                  {/* Filter Tabs & Error Report */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFilter('all')}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold ${
                          filter === 'all'
                            ? 'bg-[#F97316] text-white'
                            : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700'
                        }`}
                      >
                        All ({summary.totalRows})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFilter('importable')}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold ${
                          filter === 'importable'
                            ? 'bg-[#16A34A] text-white'
                            : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700'
                        }`}
                      >
                        Ready ({importableRows.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFilter('errors')}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold ${
                          filter === 'errors'
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700'
                        }`}
                      >
                        Blocked ({summary.errorCount})
                      </button>
                    </div>

                    {summary.errorCount > 0 && (
                      <button
                        type="button"
                        onClick={() => downloadCsvErrorReport(summary.rows, group.acronym)}
                        className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs font-semibold text-[#DC2626] dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Rejected Rows CSV</span>
                      </button>
                    )}
                  </div>

                  {/* Preview Table */}
                  <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-x-auto max-h-72">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-[#F8FAFC] dark:bg-slate-950 border-b border-[#E2E8F0] dark:border-slate-800 sticky top-0 z-10">
                        <tr className="text-[#475569] dark:text-slate-400">
                          <th className="py-2.5 px-3 font-semibold">Row</th>
                          <th className="py-2.5 px-3 font-semibold">Member</th>
                          <th className="py-2.5 px-3 font-semibold">Voter VIN</th>
                          <th className="py-2.5 px-3 font-semibold">Ward &amp; Role</th>
                          <th className="py-2.5 px-3 font-semibold">Validation Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                        {visibleRows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="py-6 px-4 text-center text-[#475569] dark:text-slate-400"
                            >
                              No rows match the selected filter.
                            </td>
                          </tr>
                        ) : (
                          visibleRows.map((row) => (
                            <tr
                              key={row.rowNumber}
                              className={
                                row.state === 'error'
                                  ? 'bg-red-50/40 dark:bg-red-950/15'
                                  : row.state === 'flagged'
                                  ? 'bg-amber-50/40 dark:bg-amber-950/15'
                                  : ''
                              }
                            >
                              <td className="py-2.5 px-3 font-mono-id text-[#475569] dark:text-slate-400 align-top">
                                #{row.rowNumber}
                              </td>
                              <td className="py-2.5 px-3 align-top">
                                <div className="font-semibold text-[#0F172A] dark:text-white">
                                  {row.raw.fullName || <span className="italic text-red-500">Missing Name</span>}
                                </div>
                                <div className="text-[11px] text-[#475569] dark:text-slate-400 font-mono-id">
                                  {row.normalizedPhone || row.raw.phone || 'No phone'}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 font-mono-id align-top">
                                <span
                                  className={
                                    row.state === 'error'
                                      ? 'text-[#DC2626] dark:text-red-400 font-semibold'
                                      : 'text-[#0F172A] dark:text-slate-200'
                                  }
                                >
                                  {row.normalizedVin || 'MISSING'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 align-top text-[#475569] dark:text-slate-300">
                                <div>{row.resolvedWard}</div>
                                <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                                  {row.resolvedPosition}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 align-top max-w-xs">
                                {row.state === 'valid' && (
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center gap-1 text-[#16A34A] dark:text-emerald-400 font-semibold">
                                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                      Ready to Import
                                    </span>
                                    {row.notes.map((n, idx) => (
                                      <p key={idx} className="text-[11px] text-[#475569] dark:text-slate-400">
                                        {n}
                                      </p>
                                    ))}
                                  </div>
                                )}
                                {row.state === 'flagged' && (
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center gap-1 text-[#D97706] dark:text-amber-400 font-semibold">
                                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                      Flagged (Imported as Pending)
                                    </span>
                                    <p className="text-[11px] text-[#92400E] dark:text-amber-300">
                                      {row.flagReason}
                                    </p>
                                  </div>
                                )}
                                {row.state === 'error' && (
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center gap-1 text-[#DC2626] dark:text-red-400 font-semibold">
                                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                                      Blocked (Will Skip)
                                    </span>
                                    <p className="text-[11px] text-[#DC2626] dark:text-red-300">
                                      {row.errorMessage}
                                    </p>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 shrink-0">
          <div className="text-xs text-[#475569] dark:text-slate-400">
            {importResult
              ? 'Group roster updated.'
              : summary && !summary.headerError
              ? `${importableRows.length} valid row(s) eligible for bulk registration${
                  summary.errorCount > 0 ? ` · ${summary.errorCount} blocked row(s) will be skipped` : ''
                }.`
              : 'Upload a CSV file or download the sample template to begin.'}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {importResult ? (
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[40px] px-5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold"
              >
                Done &amp; View Roster
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isImporting}
                  className="min-h-[40px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#475569] dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isImporting || importableRows.length === 0}
                  onClick={handleConfirmImport}
                  className="min-h-[40px] px-5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isImporting
                      ? 'Importing Members...'
                      : `Import ${importableRows.length} Valid Member${
                          importableRows.length === 1 ? '' : 's'
                        }`}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
};
