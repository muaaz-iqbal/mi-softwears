import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  HardDriveDownload,
  Lock,
  Play,
  ShieldCheck,
  Thermometer,
  X,
} from 'lucide-react';
import { formatBytes } from '../lib/api';
import { CloneJob, DriveInfo } from '../types/recovery';

interface SmartHealthModalProps {
  open: boolean;
  drives: DriveInfo[];
  initialDriveId: string;
  cloneJobs: CloneJob[];
  onClose: () => void;
  onStartClone: (driveId: string, customName?: string) => Promise<void>;
  onScanClonedDrive: (clonedImagePath: string) => void;
}

export const SmartHealthModal: React.FC<SmartHealthModalProps> = ({
  open,
  drives,
  initialDriveId,
  cloneJobs,
  onClose,
  onStartClone,
  onScanClonedDrive,
}) => {
  const [selectedId, setSelectedId] = useState(initialDriveId);
  const [imageName, setImageName] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  if (!open) return null;

  const drive = drives.find((d) => d.id === selectedId) || drives[0];
  if (!drive) return null;

  const activeCloneForDrive = cloneJobs.filter((j) => j.driveId === drive.id).slice(-1)[0];

  const handleClone = async () => {
    setErrMsg(null);
    setBusy(true);
    try {
      await onStartClone(drive.id, imageName.trim() || undefined);
    } catch (e) {
      setErrMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#080e1e] border border-slate-700/80 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                S.M.A.R.T. Disk Health Monitor &amp; Safe Byte-to-Byte Cloner
              </h2>
              <p className="text-xs text-slate-400">
                Inspect physical drive health &amp; clone dying drives to `.img` in Strict Read-Only Mode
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
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Drive Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={drive.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-medium text-white focus:outline-none"
            >
              {drives.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.fsType} • {formatBytes(d.sizeBytes)}) — Health {d.smart.overallScore}%
                </option>
              ))}
            </select>

            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-200">
                <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                {drive.smart.temperatureC} °C
              </span>
              <span
                className={`px-3 py-1 rounded-lg font-bold border ${
                  drive.smart.status === 'CRITICAL'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                }`}
              >
                {drive.smart.status} ({drive.smart.overallScore}/100)
              </span>
            </div>
          </div>

          {/* Recommendation Callout */}
          <div
            className={`rounded-xl p-3.5 border flex items-start gap-3 text-xs ${
              drive.smart.status === 'CRITICAL'
                ? 'bg-rose-950/40 border-rose-500/40 text-rose-100'
                : 'bg-emerald-950/25 border-emerald-500/30 text-emerald-100'
            }`}
          >
            {drive.smart.status === 'CRITICAL' ? (
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold">Diagnostic Verdict</div>
              <p className="mt-0.5 opacity-90">{drive.smart.recommendation}</p>
            </div>
          </div>

          {/* S.M.A.R.T. Attributes Table */}
          <div className="rounded-xl border border-slate-800 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 px-3">ID</th>
                  <th className="py-2 px-3">S.M.A.R.T. Attribute</th>
                  <th className="py-2 px-3">Current</th>
                  <th className="py-2 px-3">Worst</th>
                  <th className="py-2 px-3">Threshold</th>
                  <th className="py-2 px-3">Raw Telemetry</th>
                  <th className="py-2 px-3">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {drive.smart.attributes.map((attr) => (
                  <tr key={attr.id} className="bg-slate-950/50">
                    <td className="py-2 px-3 font-mono text-slate-400">
                      0x{attr.id.toString(16).toUpperCase().padStart(2, '0')}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-200">{attr.name}</td>
                    <td className="py-2 px-3 font-mono">{attr.current}</td>
                    <td className="py-2 px-3 font-mono text-slate-400">{attr.worst}</td>
                    <td className="py-2 px-3 font-mono text-slate-500">{attr.threshold}</td>
                    <td className="py-2 px-3 font-mono text-cyan-300">{attr.rawValue}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          attr.status === 'critical'
                            ? 'bg-rose-500/20 text-rose-300'
                            : attr.status === 'warn'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {attr.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Byte-to-Byte Disk Cloning Panel */}
          <div className="rounded-xl bg-slate-900/75 border border-slate-700/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HardDriveDownload className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Byte-to-Byte Forensic Disk Image Clone (.IMG)
                </h3>
              </div>
              <span className="flex items-center gap-1 text-[10px] text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                <Lock className="w-3 h-3" /> O_RDONLY / GENERIC_READ
              </span>
            </div>

            <p className="text-xs text-slate-400">
              Creates a complete sector-by-sector `.img` backup + `.img.map` bad-sector log + SHA-256 verification hash so you can scan the safe image without stressing physical drive heads.
            </p>

            {drive.kind !== 'trash' ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={imageName}
                  onChange={(e) => setImageName(e.target.value)}
                  placeholder="Optional clone filename (e.g. USB_Safe_Backup)"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
                />
                <button
                  disabled={busy || activeCloneForDrive?.status === 'cloning'}
                  onClick={handleClone}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg transition disabled:opacity-50"
                >
                  <HardDriveDownload className="w-3.5 h-3.5" />
                  {activeCloneForDrive?.status === 'cloning'
                    ? 'Cloning Sectors...'
                    : 'Create Safe .IMG Clone'}
                </button>
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic">
                Select a physical drive, USB, or partition above to create a raw sector `.img` clone.
              </div>
            )}

            {errMsg && (
              <div className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg p-2.5">
                {errMsg}
              </div>
            )}

            {activeCloneForDrive && (
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">
                    {activeCloneForDrive.status === 'completed'
                      ? 'Disk Clone Verified & Mounted!'
                      : `Cloning ${formatBytes(activeCloneForDrive.clonedBytes)} / ${formatBytes(activeCloneForDrive.totalBytes)}`}
                  </span>
                  <span className="font-mono text-cyan-300">
                    {Math.min(
                      100,
                      Math.round(
                        (activeCloneForDrive.clonedBytes / Math.max(1, activeCloneForDrive.totalBytes)) * 100
                      )
                    )}
                    %
                  </span>
                </div>

                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (activeCloneForDrive.clonedBytes / Math.max(1, activeCloneForDrive.totalBytes)) * 100
                        )
                      )}%`,
                    }}
                  />
                </div>

                {activeCloneForDrive.sha256 && (
                  <div className="pt-1 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 font-mono break-all">
                      <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
                      SHA-256: {activeCloneForDrive.sha256}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400 truncate font-mono">
                        Saved: {activeCloneForDrive.destinationPath}
                      </span>
                      <button
                        onClick={() => onScanClonedDrive(activeCloneForDrive.destinationPath)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 shrink-0"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        Scan Cloned Image
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
