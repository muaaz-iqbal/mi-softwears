import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FolderOpen,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { formatBytes, nexusApi } from '../lib/api';
import { RecoveredFileItem, ScanSession } from '../types/recovery';

interface RecoveryModalProps {
  open: boolean;
  session: ScanSession | null;
  selectedFiles: RecoveredFileItem[];
  onClose: () => void;
  onRecoveredRefresh: () => void;
}

export const RecoveryModal: React.FC<RecoveryModalProps> = ({
  open,
  session,
  selectedFiles,
  onClose,
  onRecoveredRefresh,
}) => {
  const [destinationDir, setDestinationDir] = useState('');
  const [organizeByCategory, setOrganizeByCategory] = useState(true);
  const [autoRepair, setAutoRepair] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [folderResult, setFolderResult] = useState<{
    destinationDir: string;
    reportPath: string;
    recoveredCount: number;
  } | null>(null);

  if (!open || !session) return null;

  const totalBytes = selectedFiles.reduce((acc, f) => acc + f.size, 0);
  const damagedCount = selectedFiles.filter((f) => f.repairable && !f.repaired).length;
  const isElectron = Boolean(window.nexusDesktop?.isElectron);

  const handleBrowseFolder = async () => {
    if (!window.nexusDesktop) return;
    const chosen = await window.nexusDesktop.selectRecoveryFolder();
    if (chosen) setDestinationDir(chosen);
  };

  const handleDownloadZip = async () => {
    setError(null);
    setBusy(true);
    try {
      await nexusApi.downloadRecoveryZip(
        session.id,
        selectedFiles.map((f) => f.id),
        autoRepair
      );
      onRecoveredRefresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverFolder = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await nexusApi.recoverToFolder(
        session.id,
        selectedFiles.map((f) => f.id),
        destinationDir.trim() || undefined,
        organizeByCategory
      );
      setFolderResult(res);
      onRecoveredRefresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#080e1e] border border-slate-700/80 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                One-Click Safe File Recovery ({selectedFiles.length} Files • {formatBytes(totalBytes)})
              </h2>
              <p className="text-xs text-slate-400">
                100% Free Unlimited Recovery — Zero Paywalls, Zero Size Caps
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Anti-Overwrite Safety Notice */}
          <div className="rounded-xl bg-cyan-950/30 border border-cyan-500/30 p-3 flex items-start gap-2.5 text-xs text-cyan-100">
            <ShieldAlert className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <strong>Anti-Overwrite Guard Active:</strong> Source drive{' '}
              <span className="font-mono text-cyan-300">{session.driveName}</span> remains locked in read-only mode. Always save recovered files to a separate drive or download bundle.
            </div>
          </div>

          {/* Options */}
          <div className="space-y-2.5 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="font-semibold text-slate-200">
                    Auto-Repair Corrupted Media Headers ({damagedCount} detected)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Automatically reconstructs broken PNG/JPG/PDF/WAV/MP4 headers &amp; CRCs during export
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoRepair}
                onChange={(e) => setAutoRepair(e.target.checked)}
                className="w-4 h-4 accent-cyan-400"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer">
              <div>
                <div className="font-semibold text-slate-200">
                  Organize into Category Subfolders (`Photos/`, `Documents/`, `Audio/`)
                </div>
                <div className="text-[11px] text-slate-400">
                  Includes SHA-256 `NexusRescue-Recovery-Report.json` verification manifest
                </div>
              </div>
              <input
                type="checkbox"
                checked={organizeByCategory}
                onChange={(e) => setOrganizeByCategory(e.target.checked)}
                className="w-4 h-4 accent-cyan-400"
              />
            </label>
          </div>

          {/* Local Folder Path Option */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Destination Folder Path (Optional — uses safe exports directory if blank)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={destinationDir}
                onChange={(e) => setDestinationDir(e.target.value)}
                placeholder={
                  isElectron
                    ? 'Select another drive folder (e.g. D:\\Recovered_Files)'
                    : 'Default workspace safe export folder'
                }
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
              />
              {isElectron && (
                <button
                  onClick={handleBrowseFolder}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-cyan-400" />
                  Browse
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-950/40 border border-rose-500/40 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {folderResult && (
            <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 p-3 text-xs text-emerald-100 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                Successfully Recovered {folderResult.recoveredCount} Files!
              </div>
              <div className="font-mono text-[11px] break-all text-slate-300">
                Saved to: {folderResult.destinationDir}
              </div>
              {isElectron && (
                <button
                  onClick={() => window.nexusDesktop?.revealInFolder(folderResult.reportPath)}
                  className="mt-1 px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 font-semibold"
                >
                  Open in Windows Explorer
                </button>
              )}
            </div>
          )}

          {/* Dual Action Buttons */}
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              disabled={busy}
              onClick={handleDownloadZip}
              className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Download ZIP Bundle
            </button>

            <button
              disabled={busy}
              onClick={handleRecoverFolder}
              className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <FolderOpen className="w-4 h-4 text-emerald-400" />
              Save to Local Folder
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
