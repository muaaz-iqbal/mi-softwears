import React from 'react';
import { FolderOpen, History, Play, Trash2 } from 'lucide-react';
import { formatBytes, formatDuration } from '../lib/api';
import { ScanSession } from '../types/recovery';

interface SavedSessionsViewProps {
  sessions: ScanSession[];
  onOpenSession: (s: ScanSession) => void;
  onResumeSession: (s: ScanSession) => void;
  onDeleteSession: (id: string) => void;
}

export const SavedSessionsView: React.FC<SavedSessionsViewProps> = ({
  sessions,
  onOpenSession,
  onResumeSession,
  onDeleteSession,
}) => {
  return (
    <div className="flex-1 overflow-y-auto bg-[#040711] p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-cyan-400" />
            Saved Scan Checkpoints &amp; Recovery Sessions
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Pause multi-hour 1TB / 2TB scans anytime and resume from the exact byte offset without re-scanning previous sectors.
          </p>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/50 border border-slate-800 p-12 text-center text-xs text-slate-400">
            No saved scan checkpoints yet. Start any Quick or Deep Scan from the Drives or Scanner tab!
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => {
              const pct = Math.min(100, Math.round((s.scannedBytes / Math.max(1, s.totalBytes)) * 100));
              return (
                <div
                  key={s.id}
                  className="rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/40 p-4 flex flex-wrap items-center justify-between gap-4 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{s.driveName}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[10px] font-bold">
                        {s.fsType}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          s.status === 'paused'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 font-mono">
                      Progress: {pct}% ({formatBytes(s.scannedBytes)} / {formatBytes(s.totalBytes)}) • Found:{' '}
                      <strong className="text-emerald-300">{s.files.length} files</strong> • Elapsed:{' '}
                      {formatDuration(s.elapsedSeconds)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {s.status === 'paused' && (
                      <button
                        onClick={() => onResumeSession(s)}
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Resume Scan
                      </button>
                    )}
                    <button
                      onClick={() => onOpenSession(s)}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-cyan-400" />
                      Open Results
                    </button>
                    <button
                      onClick={() => onDeleteSession(s.id)}
                      className="p-2 rounded-xl bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-800"
                      title="Delete session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
