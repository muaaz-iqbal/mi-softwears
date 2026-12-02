import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  Archive,
  CheckSquare,
  Database,
  Download,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Filter,
  Grid,
  HardDriveDownload,
  Layers,
  List,
  Pause,
  Play,
  Radar,
  Search,
  Sparkles,
  Square,
  StopCircle,
  Zap,
} from 'lucide-react';
import { formatBytes, formatDuration, nexusApi } from '../lib/api';
import {
  DriveInfo,
  FileCategory,
  RecoveredFileItem,
  ScanMode,
  ScanSession,
} from '../types/recovery';

interface ScanWorkspaceProps {
  drive: DriveInfo | undefined;
  session: ScanSession | null;
  scanMode: ScanMode;
  selectedFileId: string | null;
  checkedIds: Set<string>;
  bilingualHints: boolean;
  previewCacheBust: number;
  onChangeScanMode: (mode: ScanMode) => void;
  onStartScan: () => void;
  onPauseScan: () => void;
  onResumeScan: () => void;
  onCancelScan: () => void;
  onSelectFile: (file: RecoveredFileItem) => void;
  onToggleCheck: (fileId: string) => void;
  onToggleCheckAll: (fileIds: string[]) => void;
  onOpenRecoveryModal: () => void;
  onOpenSmartClone: () => void;
}

type CategoryFilter = 'all' | FileCategory | 'repairable';
type SizeFilter = 'all' | 'small' | 'medium' | 'large';
type SortKey = 'offset' | 'size' | 'confidence' | 'name';

export const ScanWorkspace: React.FC<ScanWorkspaceProps> = ({
  drive,
  session,
  scanMode,
  selectedFileId,
  checkedIds,
  bilingualHints,
  previewCacheBust,
  onChangeScanMode,
  onStartScan,
  onPauseScan,
  onResumeScan,
  onCancelScan,
  onSelectFile,
  onToggleCheck,
  onToggleCheckAll,
  onOpenRecoveryModal,
  onOpenSmartClone,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [extFilter, setExtFilter] = useState<string>('all');
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('offset');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const files = session?.files || [];

  const availableExtensions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of files) {
      counts.set(f.ext, (counts.get(f.ext) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [files]);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = files.filter((f) => {
      if (categoryFilter === 'repairable') {
        if (!f.repairable || f.repaired) return false;
      } else if (categoryFilter !== 'all' && f.category !== categoryFilter) {
        return false;
      }

      if (extFilter !== 'all' && f.ext !== extFilter) return false;

      if (sizeFilter === 'small' && f.size >= 50 * 1024) return false;
      if (sizeFilter === 'medium' && (f.size < 50 * 1024 || f.size > 1024 * 1024)) return false;
      if (sizeFilter === 'large' && f.size <= 1024 * 1024) return false;

      if (q) {
        const hay = `${f.name} .${f.ext} ${f.originalPath || ''} ${f.signatureHex} ${f.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'size') return b.size - a.size;
      if (sortBy === 'confidence') return b.confidence - a.confidence;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return a.offset - b.offset;
    });
    return list;
  }, [files, categoryFilter, extFilter, sizeFilter, searchQuery, sortBy]);

  const selectedRecoverySize = useMemo(() => {
    return files.filter((f) => checkedIds.has(f.id)).reduce((acc, f) => acc + f.size, 0);
  }, [files, checkedIds]);

  const progressPct = session
    ? Math.min(100, Math.round((session.scannedBytes / Math.max(1, session.totalBytes)) * 100))
    : 0;

  const isScanning = session?.status === 'scanning';
  const isPaused = session?.status === 'paused';

  const getFileIcon = (f: RecoveredFileItem) => {
    switch (f.category) {
      case 'photos':
        return <FileImage className="w-4 h-4 text-cyan-400" />;
      case 'videos':
        return <FileVideo className="w-4 h-4 text-violet-400" />;
      case 'audio':
        return <FileAudio className="w-4 h-4 text-amber-400" />;
      case 'documents':
        return <FileText className="w-4 h-4 text-emerald-400" />;
      case 'archives':
        return <Archive className="w-4 h-4 text-orange-400" />;
      case 'databases':
        return <Database className="w-4 h-4 text-pink-400" />;
      default:
        return <Layers className="w-4 h-4 text-slate-400" />;
    }
  };

  const repairableCount = files.filter((f) => f.repairable && !f.repaired).length;
  const allFilteredChecked =
    filteredFiles.length > 0 && filteredFiles.every((f) => checkedIds.has(f.id));

  return (
    <main className="flex-1 flex flex-col min-w-0 bg-[#050811] overflow-hidden">
      {/* S.M.A.R.T. Dying Hardware Safety Banner */}
      {session?.errorMessage && (
        <div className="bg-amber-950/75 border-b border-amber-500/40 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100">
          <span>{session.errorMessage.replace('ADMIN_RAW_ACCESS_REQUIRED: ', '')}</span>
          {window.nexusDesktop?.relaunchAsAdmin && (
            <button
              onClick={() => window.nexusDesktop?.relaunchAsAdmin?.()}
              className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shrink-0"
            >
              Relaunch as Administrator
            </button>
          )}
        </div>
      )}
      {drive?.smart.cloneRecommended && (
        <div className="bg-gradient-to-r from-rose-950/90 via-rose-900/60 to-amber-950/80 border-b border-rose-500/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0 animate-pulse" />
            <div className="text-xs">
              <span className="font-bold text-rose-200">
                S.M.A.R.T. PHYSICAL DRIVE FAILURE WARNING ({drive.smart.reallocatedSectors} Bad Sectors • {drive.smart.temperatureC}°C):
              </span>{' '}
              <span className="text-rose-100/90">
                {bilingualHints
                  ? 'Ye hard drive kharab ho rahi hai — pehle Strict Read-Only Disk Image (.img) Clone banayein taake drive mazeed damage na ho!'
                  : drive.smart.recommendation}
              </span>
            </div>
          </div>
          <button
            onClick={onOpenSmartClone}
            className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-rose-500/25 transition shrink-0"
          >
            <HardDriveDownload className="w-3.5 h-3.5" />
            Clone Drive to .IMG First
          </button>
        </div>
      )}

      {/* Top Scan Control & Telemetry Deck */}
      <div className="p-4 border-b border-slate-800/80 bg-[#080e1e]/70 space-y-3.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white tracking-tight">
                {drive ? drive.name : 'Select a Storage Volume'}
              </h1>
              {drive && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  {drive.fsType}
                </span>
              )}
            </div>
            {drive && (
              <p className="text-xs text-slate-400 mt-0.5">
                {drive.model} • Serial <span className="font-mono text-slate-300">{drive.serial}</span> • Capacity{' '}
                <span className="text-slate-200 font-medium">{formatBytes(drive.sizeBytes)}</span>
              </p>
            )}
          </div>

          {/* Scan Mode + Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher */}
            <div className="inline-flex rounded-xl bg-slate-900/90 p-1 border border-slate-800">
              <button
                disabled={isScanning}
                onClick={() => onChangeScanMode('quick')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  scanMode === 'quick'
                    ? 'bg-slate-800 text-cyan-300 shadow border border-cyan-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Fast scan for Recycle Bin ($I/$R), Trash, and deleted directory/MFT entries"
              >
                <Zap className="w-3.5 h-3.5" />
                Quick Scan
              </button>
              <button
                disabled={isScanning}
                onClick={() => onChangeScanMode('deep')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  scanMode === 'deep'
                    ? 'bg-cyan-500/20 text-cyan-200 shadow border border-cyan-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Sector-by-sector raw magic-byte file carving + corrupted header detection for formatted/RAW drives"
              >
                <Radar className="w-3.5 h-3.5" />
                Deep Raw Carve
              </button>
            </div>

            {/* Start / Pause / Resume / Cancel */}
            {!isScanning && !isPaused && (
              <button
                disabled={!drive}
                onClick={onStartScan}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 transition disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {session?.status === 'completed' ? 'Rescan Drive' : 'Start Scan'}
              </button>
            )}

            {isScanning && (
              <>
                <button
                  onClick={onPauseScan}
                  className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 font-semibold text-xs flex items-center gap-1.5 transition"
                >
                  <Pause className="w-3.5 h-3.5" />
                  Pause &amp; Save Session
                </button>
                <button
                  onClick={onCancelScan}
                  className="p-2 rounded-xl bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-800 transition"
                  title="Stop scan"
                >
                  <StopCircle className="w-4 h-4" />
                </button>
              </>
            )}

            {isPaused && (
              <>
                <button
                  onClick={onResumeScan}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Resume Scan ({progressPct}%)
                </button>
                <button
                  onClick={onCancelScan}
                  className="p-2 rounded-xl bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-800 transition"
                  title="Cancel paused session"
                >
                  <StopCircle className="w-4 h-4" />
                </button>
              </>
            )}

            {/* 1-Click Recover CTA */}
            <button
              disabled={checkedIds.size === 0}
              onClick={onOpenRecoveryModal}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 disabled:shadow-none transition"
            >
              <Download className="w-3.5 h-3.5" />
              Recover {checkedIds.size > 0 ? `(${checkedIds.size} • ${formatBytes(selectedRecoverySize)})` : ''}
            </button>
          </div>
        </div>

        {/* Live Progress Bar & Sector Matrix */}
        {session && (
          <div className="bg-slate-900/75 border border-slate-800/90 rounded-xl p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    isScanning
                      ? 'bg-cyan-400 animate-ping'
                      : isPaused
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                  }`}
                />
                <span className="font-semibold text-slate-200">
                  {isScanning
                    ? `Scanning Sector LBA #${Math.floor(session.scannedBytes / 512).toLocaleString()}...`
                    : isPaused
                      ? `Session Paused & Saved at Offset 0x${session.scannedBytes.toString(16).toUpperCase()}`
                      : `Scan Complete — ${files.length} Recoverable Files Located`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400">
                <span>
                  <strong className="text-cyan-300">{progressPct}%</strong> ({formatBytes(session.scannedBytes)} /{' '}
                  {formatBytes(session.totalBytes)})
                </span>
                {isScanning && (
                  <span className="text-emerald-300">{session.speedMBps.toFixed(1)} MB/s</span>
                )}
                <span>Elapsed: {formatDuration(session.elapsedSeconds)}</span>
                {isScanning && <span>ETA: {formatDuration(session.etaSeconds)}</span>}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="h-2 w-full rounded-full bg-slate-950 overflow-hidden border border-slate-800/80">
              <div
                className={`h-full transition-all duration-150 ${
                  isPaused
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                    : 'bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* 120-Block Live Sector Matrix */}
            <div className="space-y-1">
              <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] sm:grid-cols-[repeat(40,minmax(0,1fr))] gap-0.5">
                {session.sectorBlocks.map((blk) => {
                  const color =
                    blk.state === 'file_hit'
                      ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]'
                      : blk.state === 'corrupted_hit'
                        ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]'
                        : blk.state === 'bad_sector'
                          ? 'bg-rose-500'
                          : blk.state === 'scanned'
                            ? 'bg-cyan-500/35'
                            : 'bg-slate-800/70';
                  return <div key={blk.index} className={`h-2 rounded-[2px] ${color}`} />;
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-400 pt-0.5">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <i className="w-2 h-2 rounded-xs bg-emerald-400 inline-block" /> Signature Carved ({files.length - repairableCount})
                  </span>
                  <span className="flex items-center gap-1">
                    <i className="w-2 h-2 rounded-xs bg-amber-400 inline-block" /> Corrupted Header — AI Repairable ({repairableCount})
                  </span>
                  <span className="flex items-center gap-1">
                    <i className="w-2 h-2 rounded-xs bg-cyan-500/50 inline-block" /> Verified Sector
                  </span>
                </div>
                <span className="font-mono text-slate-500">
                  Stride: {session.sectorStride}B • Read-Only Handle
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ['all', `All (${files.length})`],
                ['photos', 'Photos'],
                ['videos', 'Videos'],
                ['audio', 'Audio'],
                ['documents', 'Documents'],
                ['archives', 'Archives'],
                ['databases', 'DB'],
                ['repairable', `Needs Repair (${repairableCount})`],
              ] as Array<[CategoryFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setCategoryFilter(key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                  categoryFilter === key
                    ? key === 'repairable'
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                      : 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                    : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800/80'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Search, Extension, Size & View Switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search .mp4, .jpg, .pdf, name..."
                className="pl-8 pr-3 py-1 rounded-lg bg-slate-900 border border-slate-800 focus:border-cyan-500/60 focus:outline-none text-xs text-slate-200 placeholder:text-slate-500 w-48"
              />
            </div>

            <select
              value={extFilter}
              onChange={(e) => setExtFilter(e.target.value)}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none"
              title="Filter by File Extension"
            >
              <option value="all">All Formats</option>
              {availableExtensions.map(([ext, count]) => (
                <option key={ext} value={ext}>
                  .{ext.toUpperCase()} ({count})
                </option>
              ))}
            </select>

            <select
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value as SizeFilter)}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none"
              title="Filter by File Size"
            >
              <option value="all">Any Size</option>
              <option value="small">&lt; 50 KB</option>
              <option value="medium">50 KB – 1 MB</option>
              <option value="large">&gt; 1 MB</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none"
              title="Sort Discovered Files"
            >
              <option value="offset">Sort: Sector LBA</option>
              <option value="size">Sort: Largest</option>
              <option value="confidence">Sort: Integrity</option>
              <option value="name">Sort: Name</option>
            </select>

            <div className="inline-flex rounded-lg bg-slate-900 border border-slate-800 p-0.5">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1 rounded ${viewMode === 'table' ? 'bg-slate-800 text-cyan-300' : 'text-slate-500'}`}
                title="Forensic Table View"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1 rounded ${viewMode === 'grid' ? 'bg-slate-800 text-cyan-300' : 'text-slate-500'}`}
                title="Visual Thumbnail Grid"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Area */}
      <div className="flex-1 overflow-y-auto">
        {!session ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(34,211,238,0.15)]">
              <Radar className="w-8 h-8 text-cyan-400" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Ready for Forensic Sector Recovery
            </h2>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              {bilingualHints
                ? 'Left side se koi bhi USB, Hard Drive, ya Recycle Bin select karein aur "Start Scan" dabayein. Formatted drives ke liye "Deep Raw Carve" magic bytes (headers/footers) se deleted photos, videos aur PDFs wapas nikalta hai!'
                : 'Select any connected USB drive, partition, disk image (.img), or System Recycle Bin on the left and click Start Scan to begin strict read-only file discovery.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={onStartScan}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-cyan-500/20 transition"
              >
                <Play className="w-4 h-4 fill-current" />
                Scan Selected Drive Now
              </button>
            </div>
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-400 text-xs">
            <Filter className="w-8 h-8 text-slate-600 mb-2" />
            {isScanning
              ? 'Scanning sectors in real time... Discovered files will appear immediately.'
              : 'No files match the active filter criteria.'}
          </div>
        ) : viewMode === 'table' ? (
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#091022] border-b border-slate-800 text-[10px] font-semibold uppercase tracking-wider text-slate-400 z-10">
              <tr>
                <th className="py-2.5 pl-4 pr-2 w-9">
                  <button
                    onClick={() => onToggleCheckAll(filteredFiles.map((f) => f.id))}
                    className="text-slate-400 hover:text-cyan-300"
                    title="Select / Deselect All Filtered Files"
                  >
                    {allFilteredChecked ? (
                      <CheckSquare className="w-4 h-4 text-cyan-400" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-2.5 px-2">Recovered File</th>
                <th className="py-2.5 px-2">Type</th>
                <th className="py-2.5 px-2">Size</th>
                <th className="py-2.5 px-2 hidden lg:table-cell">Disk Sector / Offset</th>
                <th className="py-2.5 px-2 hidden md:table-cell">Method</th>
                <th className="py-2.5 pr-4 pl-2">Integrity / Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {filteredFiles.map((f) => {
                const isSelected = f.id === selectedFileId;
                const isChecked = checkedIds.has(f.id);
                return (
                  <tr
                    key={f.id}
                    onClick={() => onSelectFile(f)}
                    className={`cursor-pointer transition ${
                      isSelected
                        ? 'bg-cyan-500/12 text-white'
                        : 'hover:bg-slate-900/80 text-slate-200'
                    }`}
                  >
                    <td
                      className="py-2.5 pl-4 pr-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCheck(f.id);
                      }}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-cyan-400" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-600 hover:text-slate-400" />
                      )}
                    </td>
                    <td className="py-2.5 px-2 max-w-[240px]">
                      <div className="flex items-center gap-2 min-w-0">
                        {getFileIcon(f)}
                        <div className="min-w-0">
                          <div className="font-medium truncate">{f.name}</div>
                          {f.originalPath && (
                            <div className="text-[10px] text-slate-500 truncate">{f.originalPath}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-300 font-mono text-[10px] uppercase border border-slate-700/60">
                        .{f.ext}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                      {formatBytes(f.size)}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[11px] text-slate-400 hidden lg:table-cell whitespace-nowrap">
                      {f.source === 'recycle_bin'
                        ? '$Recycle.Bin ($I/$R)'
                        : `LBA #${f.sector} (0x${f.offset.toString(16).toUpperCase()})`}
                    </td>
                    <td className="py-2.5 px-2 hidden md:table-cell">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                        {f.source === 'deleted_entry'
                          ? 'FAT32 0xE5 Entry'
                          : f.source === 'recycle_bin'
                            ? 'Quick Trash'
                            : 'Magic Carve'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 pl-2 whitespace-nowrap">
                      {f.repaired ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          <Sparkles className="w-3 h-3" /> Repaired 99%
                        </span>
                      ) : f.integrity === 'corrupted_header' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          <Sparkles className="w-3 h-3" /> Header Damaged (AI Fix)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                          {f.confidence}% Intact
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          /* Visual Thumbnail Grid View */
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredFiles.map((f) => {
              const isSelected = f.id === selectedFileId;
              const isChecked = checkedIds.has(f.id);
              const canShowImg = f.category === 'photos' && (f.integrity !== 'corrupted_header' || f.repaired);

              return (
                <div
                  key={f.id}
                  onClick={() => onSelectFile(f)}
                  className={`rounded-xl border overflow-hidden cursor-pointer transition flex flex-col ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_16px_rgba(34,211,238,0.15)]'
                      : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div className="h-28 bg-slate-950 relative flex items-center justify-center overflow-hidden">
                    {canShowImg && session ? (
                      <img
                        src={nexusApi.previewUrl(session.id, f.id, previewCacheBust)}
                        alt={f.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-slate-500">
                        {getFileIcon(f)}
                        <span className="text-[10px] font-mono uppercase">.{f.ext}</span>
                      </div>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCheck(f.id);
                      }}
                      className="absolute top-2 left-2 p-1 rounded bg-slate-950/80 text-white"
                    >
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-cyan-400" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                    {f.integrity === 'corrupted_header' && !f.repaired && (
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-amber-500/90 text-slate-950 font-bold text-[9px]">
                        NEEDS REPAIR
                      </span>
                    )}
                  </div>
                  <div className="p-2.5">
                    <div className="text-xs font-medium text-slate-200 truncate">{f.name}</div>
                    <div className="text-[10px] text-slate-400 flex items-center justify-between mt-1">
                      <span>{formatBytes(f.size)}</span>
                      <span className="font-mono">LBA #{f.sector}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
