import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Disc,
  HardDrive,
  History,
  Play,
  RefreshCw,
  Trash2,
  Usb,
} from 'lucide-react';
import { formatBytes } from '../lib/api';
import { DriveInfo, ScanSession } from '../types/recovery';

interface DriveSidebarProps {
  drives: DriveInfo[];
  selectedDriveId: string;
  sessions: ScanSession[];
  activeSessionId: string | null;
  bilingualHints: boolean;
  onSelectDrive: (driveId: string) => void;
  onRefreshDrives: () => void;
  onSelectSession: (session: ScanSession) => void;
  onResumeSession: (session: ScanSession) => void;
  onDeleteSession: (sessionId: string) => void;
  onOpenSmartModal: (driveId: string) => void;
}

export const DriveSidebar: React.FC<DriveSidebarProps> = ({
  drives,
  selectedDriveId,
  sessions,
  activeSessionId,
  bilingualHints,
  onSelectDrive,
  onRefreshDrives,
  onSelectSession,
  onResumeSession,
  onDeleteSession,
  onOpenSmartModal,
}) => {
  const removableDrives = drives.filter((d) => d.kind === 'usb' || d.kind === 'sd_card');
  const systemAndTrash = drives.filter((d) => d.kind === 'trash' || d.kind === 'internal');
  const diskImages = drives.filter((d) => d.kind === 'disk_image');

  const renderDriveCard = (d: DriveInfo) => {
    const selected = d.id === selectedDriveId;
    const usedRatio =
      d.sizeBytes > 0 ? Math.min(100, Math.max(8, ((d.sizeBytes - d.freeBytes) / d.sizeBytes) * 100)) : 50;

    const Icon =
      d.kind === 'usb' || d.kind === 'sd_card'
        ? Usb
        : d.kind === 'trash'
          ? Trash2
          : d.kind === 'disk_image'
            ? Disc
            : HardDrive;

    const smartBadge =
      d.smart.status === 'CRITICAL' ? (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenSmartModal(d.id);
          }}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse"
          title="Critical S.M.A.R.T. warning — Click to inspect & clone drive!"
        >
          <AlertTriangle className="w-3 h-3 text-rose-400" />
          {d.smart.overallScore}% DYING
        </button>
      ) : (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenSmartModal(d.id);
          }}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 hover:bg-emerald-500/20 transition"
          title="S.M.A.R.T. Health Optimal — Click for full diagnostics"
        >
          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
          {d.smart.overallScore}%
        </button>
      );

    return (
      <div
        key={d.id}
        onClick={() => onSelectDrive(d.id)}
        className={`group rounded-xl p-2.5 cursor-pointer border transition-all ${
          selected
            ? 'bg-cyan-500/10 border-cyan-400/50 shadow-[0_0_20px_rgba(34,211,238,0.1)]'
            : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`p-2 rounded-lg shrink-0 ${
                d.smart.status === 'CRITICAL'
                  ? 'bg-rose-500/15 text-rose-400'
                  : selected
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'bg-slate-800 text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-100 truncate" title={d.name}>
                {d.name}
              </div>
              <div className="text-[10px] text-slate-400 truncate">{d.mountPath}</div>
            </div>
          </div>
          {smartBadge}
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono font-semibold border border-slate-700/70">
              {d.fsType}
            </span>
            <span>{formatBytes(d.sizeBytes)}</span>
          </div>
          <span className="text-slate-500 font-mono">{d.smart.temperatureC}°C</span>
        </div>

        <div className="mt-1.5 h-1 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full ${
              d.smart.status === 'CRITICAL'
                ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                : 'bg-gradient-to-r from-cyan-500 to-emerald-400'
            }`}
            style={{ width: `${usedRatio}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <aside className="w-72 bg-[#070c18]/90 border-r border-slate-800/80 flex flex-col shrink-0 select-none overflow-hidden">
      {/* Header */}
      <div className="px-3.5 py-3 border-b border-slate-800/80 flex items-center justify-between">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Storage &amp; USB Drives
          </h2>
          {bilingualHints && (
            <p className="text-[10px] text-slate-400 mt-0.5">
              Drive ya USB select karein scan ke liye
            </p>
          )}
        </div>
        <button
          onClick={onRefreshDrives}
          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-cyan-300 border border-slate-800 transition"
          title="Refresh connected drives & USB devices"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable Drives + Saved Sessions */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {removableDrives.length > 0 && (
          <section className="space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400/90 px-1">
              USB / External Drives ({removableDrives.length})
            </div>
            {removableDrives.map(renderDriveCard)}
          </section>
        )}

        {systemAndTrash.length > 0 && (
          <section className="space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1">
              Trash &amp; System Volumes ({systemAndTrash.length})
            </div>
            {systemAndTrash.map(renderDriveCard)}
          </section>
        )}

        {diskImages.length > 0 && (
          <section className="space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400/90 px-1">
              Cloned &amp; Mounted Images ({diskImages.length})
            </div>
            {diskImages.map(renderDriveCard)}
          </section>
        )}

        {/* Saved / Paused Sessions Section */}
        <section className="pt-2 border-t border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <History className="w-3 h-3 text-cyan-400" />
              Saved Sessions ({sessions.length})
            </span>
          </div>

          {sessions.length === 0 ? (
            <div className="text-[11px] text-slate-500 bg-slate-900/40 border border-slate-800/60 rounded-lg p-2.5 text-center">
              Paused or completed 1TB/2TB scan checkpoints appear here automatically.
            </div>
          ) : (
            <div className="space-y-1.5">
              {sessions.slice(0, 8).map((s) => {
                const pct =
                  s.totalBytes > 0 ? Math.min(100, Math.round((s.scannedBytes / s.totalBytes) * 100)) : 0;
                const isActive = s.id === activeSessionId;
                return (
                  <div
                    key={s.id}
                    onClick={() => onSelectSession(s)}
                    className={`rounded-lg p-2 border cursor-pointer transition ${
                      isActive
                        ? 'bg-slate-800/90 border-cyan-500/40'
                        : 'bg-slate-900/50 border-slate-800/70 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-medium text-slate-200 truncate">
                        {s.driveName}
                      </span>
                      <span
                        className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                          s.status === 'paused'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : s.status === 'scanning'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                      <span>
                        {s.files.length} files • {pct}%
                      </span>
                      <div className="flex items-center gap-1">
                        {s.status === 'paused' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onResumeSession(s);
                            }}
                            className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-medium flex items-center gap-0.5"
                            title="Resume scan from saved sector checkpoint"
                          >
                            <Play className="w-2.5 h-2.5" /> Resume
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSession(s.id);
                          }}
                          className="p-0.5 text-slate-500 hover:text-rose-400"
                          title="Delete saved session"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
