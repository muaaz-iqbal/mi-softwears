import React from 'react';
import {
  Activity,
  Cpu,
  HardDriveDownload,
  Lock,
  Minus,
  PlusCircle,
  Settings,
  Square,
  X,
} from 'lucide-react';
import { EngineHealthInfo } from '../types/recovery';

interface TitleBarProps {
  health: EngineHealthInfo | null;
  activeAccent: 'cyan' | 'emerald' | 'violet';
  onOpenSmartClone: () => void;
  onOpenAttachImage: () => void;
  onOpenSettings: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  health,
  activeAccent,
  onOpenSmartClone,
  onOpenAttachImage,
  onOpenSettings,
}) => {
  const isElectron = Boolean(window.nexusDesktop?.isElectron);

  const accentGlow =
    activeAccent === 'emerald'
      ? 'from-emerald-400 to-cyan-400'
      : activeAccent === 'violet'
        ? 'from-violet-400 to-cyan-400'
        : 'from-cyan-400 to-emerald-400';

  return (
    <header className="h-12 bg-[#070c18]/95 border-b border-slate-800/80 px-3 flex items-center justify-between select-none shrink-0 app-drag-region z-30">
      {/* Left Brand & Author Identity */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 border border-cyan-500/40 shadow-[0_0_16px_rgba(34,211,238,0.2)]">
          <img src="./logo.svg" alt="NexusRescue" className="w-6 h-6" />
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`font-bold tracking-tight text-base bg-gradient-to-r ${accentGlow} bg-clip-text text-transparent`}
          >
            NexusRescue
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
            v1.0 PRO • FREE
          </span>
          <span className="hidden md:inline-flex items-center text-[11px] text-slate-400 border-l border-slate-800 pl-2.5">
            MI Softwares • <strong className="text-slate-200 ml-1 font-medium">Muaaz Iqbal</strong>
          </span>
        </div>
      </div>

      {/* Center Hardware & Engine Telemetry Badges */}
      <div className="hidden xl:flex items-center gap-2 app-no-drag">
        <div
          title="Source drives are opened with OS kernel O_RDONLY / GENERIC_READ flags so damaged drives are never overwritten"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium"
        >
          <Lock className="w-3.5 h-3.5 text-emerald-400" />
          <span>STRICT READ-ONLY LOCK</span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-700/80 text-slate-300 text-[11px]">
          <Cpu className="w-3.5 h-3.5 text-cyan-400" />
          <span>{health?.engine.engineName || 'C++17 Native Core'}</span>
          <span className="text-slate-500">•</span>
          <span className="text-cyan-300 font-mono text-[10px]">
            NTFS · FAT32 · exFAT · ext4 · APFS
          </span>
        </div>
      </div>

      {/* Right Quick Actions & Desktop Window Chrome */}
      <div className="flex items-center gap-1.5 app-no-drag">
        <button
          onClick={onOpenAttachImage}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition"
          title="Mount or upload a raw disk image (.img, .dd, .iso, .raw)"
        >
          <PlusCircle className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Attach .IMG</span>
        </button>

        <button
          onClick={onOpenSmartClone}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition"
          title="S.M.A.R.T. Disk Health Monitor & Byte-to-Byte Safe Cloner"
        >
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">S.M.A.R.T. &amp; Clone</span>
        </button>

        <button
          onClick={onOpenSettings}
          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 transition"
          title="Engine Settings, Themes & About MI Softwares"
        >
          <Settings className="w-4 h-4" />
        </button>

        {isElectron && (
          <div className="flex items-center ml-2 pl-2 border-l border-slate-800 gap-0.5">
            <button
              onClick={() => window.nexusDesktop?.minimize()}
              className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition"
              title="Minimize"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => window.nexusDesktop?.toggleMaximize()}
              className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition"
              title="Maximize"
            >
              <Square className="w-3 h-3" />
            </button>
            <button
              onClick={() => window.nexusDesktop?.close()}
              className="p-1.5 rounded hover:bg-rose-600 text-slate-400 hover:text-white transition"
              title="Close NexusRescue"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
