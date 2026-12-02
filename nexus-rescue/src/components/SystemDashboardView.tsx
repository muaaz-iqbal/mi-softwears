import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Disc,
  HardDrive,
  HardDriveDownload,
  Lock,
  PlusCircle,
  Radar,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Thermometer,
  Trash2,
  Usb,
  Zap,
} from 'lucide-react';
import { formatBytes } from '../lib/api';
import { DriveInfo, EngineHealthInfo, ScanMode } from '../types/recovery';

interface SystemDashboardViewProps {
  drives: DriveInfo[];
  health: EngineHealthInfo | null;
  bilingualHints: boolean;
  onLaunchScan: (driveId: string, mode: ScanMode) => void;
  onOpenSmartClone: (driveId: string) => void;
  onOpenAttachImage: () => void;
  onOpenRepairStudio: () => void;
  onRefreshDrives: () => void;
}

export const SystemDashboardView: React.FC<SystemDashboardViewProps> = ({
  drives,
  health,
  bilingualHints,
  onLaunchScan,
  onOpenSmartClone,
  onOpenAttachImage,
  onOpenRepairStudio,
  onRefreshDrives,
}) => {
  const realDrives = drives.filter((d) => !d.isVirtualLab);
  const sandboxDrives = drives.filter((d) => d.isVirtualLab);
  const isWinNonAdmin =
    Boolean(window.nexusDesktop?.isElectron) &&
    health?.engine.platform === 'win32' &&
    health?.engine.isElevatedAdmin === false;

  const renderHardwareCard = (d: DriveInfo) => {
    const usedBytes = Math.max(0, d.sizeBytes - d.freeBytes);
    const usedPct =
      d.sizeBytes > 0 ? Math.min(100, Math.max(6, Math.round((usedBytes / d.sizeBytes) * 100))) : 35;
    const isCritical = d.smart.status === 'CRITICAL';

    const Icon =
      d.kind === 'usb' || d.kind === 'sd_card'
        ? Usb
        : d.kind === 'trash'
          ? Trash2
          : d.kind === 'disk_image'
            ? Disc
            : HardDrive;

    return (
      <div
        key={d.id}
        className={`rounded-2xl p-4 border transition-all flex flex-col justify-between backdrop-blur-md ${
          isCritical
            ? 'bg-gradient-to-br from-rose-950/40 via-[#0a1022] to-[#080d1b] border-rose-500/40 hover:border-rose-400/70'
            : 'bg-gradient-to-br from-[#0c152c]/90 via-[#091020] to-[#070c18] border-slate-800/90 hover:border-cyan-500/40 hover:shadow-[0_8px_30px_rgba(34,211,238,0.08)]'
        }`}
      >
        <div>
          {/* Top Row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                  isCritical
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                    : d.kind === 'usb'
                      ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300'
                      : d.kind === 'trash'
                        ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                        : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white truncate" title={d.name}>
                    {d.name}
                  </h3>
                  <span className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 font-mono text-[10px] font-bold border border-slate-700/80 shrink-0">
                    {d.fsType}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">{d.model}</p>
              </div>
            </div>

            {/* S.M.A.R.T. Pill */}
            <button
              onClick={() => onOpenSmartClone(d.id)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border shrink-0 transition ${
                isCritical
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
              }`}
              title="Click to inspect S.M.A.R.T. attributes & Disk Cloner"
            >
              {isCritical ? (
                <AlertTriangle className="w-3 h-3 text-rose-400" />
              ) : (
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              )}
              {d.smart.overallScore}% Health
            </button>
          </div>

          {/* Capacity & Telemetry Bar */}
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 font-medium">
                {formatBytes(d.sizeBytes)}{' '}
                <span className="text-slate-500">
                  ({d.freeBytes > 0 ? `${formatBytes(d.freeBytes)} free` : 'Raw Image'})
                </span>
              </span>
              <span className="flex items-center gap-1 text-slate-400 font-mono text-[10px]">
                <Thermometer className="w-3 h-3 text-cyan-400" />
                {d.smart.temperatureC}°C • {d.mountPath}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-950 border border-slate-800/80 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  isCritical
                    ? 'bg-gradient-to-r from-rose-500 to-amber-400'
                    : 'bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400'
                }`}
                style={{ width: `${usedPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 pt-3 border-t border-slate-800/70 flex items-center gap-2">
          {isCritical ? (
            <button
              onClick={() => onOpenSmartClone(d.id)}
              className="flex-1 py-2 px-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-rose-500/20 transition"
            >
              <HardDriveDownload className="w-3.5 h-3.5" />
              Clone Dying Drive (.IMG)
            </button>
          ) : null}

          <button
            onClick={() => onLaunchScan(d.id, 'quick')}
            className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
          >
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            Quick Scan
          </button>

          {d.kind !== 'trash' && (
            <button
              onClick={() => onLaunchScan(d.id, 'deep')}
              className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-cyan-500/15 transition"
            >
              <Radar className="w-3.5 h-3.5" />
              Deep Carve
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#040711] p-6 space-y-6">
      {/* Top Hero System Banner */}
      <div className="relative rounded-3xl overflow-hidden border border-cyan-500/25 bg-gradient-to-r from-[#091328] via-[#070e1f] to-[#081a24] p-6 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4 max-w-2xl">
            <img
              src="./app-icon.png"
              alt="NexusRescue Pro"
              className="w-16 h-16 rounded-2xl shadow-[0_0_30px_rgba(34,211,238,0.3)] shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold text-white tracking-tight">
                  NexusRescue Pro <span className="text-cyan-400">v2.0</span>
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  100% Free Public Suite • MI Softwares
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                {bilingualHints
                  ? 'Apni Windows Hard Drive (C:, D:), USB Flash Drive, SD Card ya Recycle Bin select karein. Strict Read-Only Kernel Shield aapki drive ko 100% safe rakhta hai!'
                  : 'Select any local partition, formatted USB stick, SD card, or Recycle Bin below. All drives are accessed through a Strict Read-Only Kernel Shield.'}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-2.5 text-[11px] text-slate-400">
                <span className="flex items-center gap-1 text-emerald-300">
                  <Lock className="w-3.5 h-3.5" /> Strict Read-Only Kernel Shield
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-cyan-300">
                  <Cpu className="w-3.5 h-3.5" /> {health?.engine.engineName || 'C++17 Native Core'}
                </span>
                <span>•</span>
                <span className="font-mono text-slate-300">
                  Host: {health?.engine.hostname || 'Local Workstation'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isWinNonAdmin && (
              <button
                onClick={() => window.nexusDesktop?.relaunchAsAdmin?.()}
                className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 font-bold text-xs flex items-center gap-2 transition"
                title="Relaunch NexusRescue with Windows Administrator privileges for raw physical sector access"
              >
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                Unlock Raw Disk Admin Mode
              </button>
            )}
            <button
              onClick={onOpenAttachImage}
              className="px-4 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-700 font-semibold text-xs flex items-center gap-2 transition"
            >
              <PlusCircle className="w-4 h-4 text-cyan-400" />
              Mount Disk Image (.IMG)
            </button>
            <button
              onClick={onOpenRepairStudio}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-cyan-500/20 transition"
            >
              <Sparkles className="w-4 h-4" />
              AI File Repair Studio
            </button>
          </div>
        </div>
      </div>

      {/* Connected System & Removable Drives */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-cyan-400" />
              Connected System Drives, USBs &amp; Recycle Bin ({realDrives.length})
            </h2>
          </div>
          <button
            onClick={onRefreshDrives}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
            Refresh Devices
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {realDrives.map(renderHardwareCard)}
        </div>
      </section>

      {/* Forensic Test Lab Section */}
      {sandboxDrives.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                Interactive Forensic Test Lab (Pre-Loaded Formatted FAT32 USB &amp; Dying NTFS HDD)
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Test live raw magic-byte carving, Pause/Resume, S.M.A.R.T. `.img` cloning, and AI corrupted PNG/PDF header repair safely!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sandboxDrives.map(renderHardwareCard)}
          </div>
        </section>
      )}
    </div>
  );
};
