import React, { useState } from 'react';
import {
  Award,
  Cpu,
  Heart,
  Lock,
  Palette,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AppSettings, EngineHealthInfo } from '../types/recovery';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  health: EngineHealthInfo | null;
  onClose: () => void;
  onSave: (partial: Partial<AppSettings>) => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  health,
  onClose,
  onSave,
}) => {
  const [tab, setTab] = useState<'engine' | 'safety' | 'appearance' | 'about'>('engine');
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleApply = async () => {
    setSaving(true);
    await onSave(draft);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#080e1e] border border-slate-700/80 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                NexusRescue Preferences &amp; System Architecture
              </h2>
              <p className="text-xs text-slate-400">
                Configure Raw Carving Engine, Safety Locks, UI Theme &amp; MI Softwares Edition Info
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

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 border-b border-slate-800 flex gap-2 text-xs font-semibold">
          {(
            [
              ['engine', 'Engine & Carving', Cpu],
              ['safety', 'Safety & AI Repair', ShieldCheck],
              ['appearance', 'Theme & Language', Palette],
              ['about', 'About MI Softwares', Award],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3 py-2 rounded-t-lg flex items-center gap-1.5 border-b-2 transition ${
                tab === key
                  ? 'border-cyan-400 text-cyan-300 bg-slate-900/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {tab === 'engine' && (
            <div className="space-y-4">
              <div>
                <label className="block font-semibold text-slate-200 mb-1">
                  Sector Scan Alignment Stride
                </label>
                <p className="text-[11px] text-slate-400 mb-2">
                  512B matches classic MBR/FAT32/NTFS sectors; 64B finds unaligned embedded fragments; 4096B maximizes speed on modern NVMe SSDs.
                </p>
                <select
                  value={draft.sectorAlignment}
                  onChange={(e) =>
                    setDraft({ ...draft, sectorAlignment: Number(e.target.value) as 512 | 4096 | 64 })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                >
                  <option value={512}>512 Bytes — Standard Forensic Sector Alignment (Recommended)</option>
                  <option value={4096}>4096 Bytes (4K) — Ultra-Fast Modern NVMe / APFS / ext4</option>
                  <option value={64}>64 Bytes — Deep Sub-Sector Unaligned Fragment Carving</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-200 mb-1">
                  Sequential I/O Read Buffer Window
                </label>
                <select
                  value={draft.readBufferKB}
                  onChange={(e) =>
                    setDraft({ ...draft, readBufferKB: Number(e.target.value) as 256 | 1024 | 4096 })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                >
                  <option value={256}>256 KB — Gentle Mode (Best for unstable USBs)</option>
                  <option value={1024}>1 MB — Balanced High-Speed Sequential Scan (Default)</option>
                  <option value={4096}>4 MB — Maximum NVMe SSD Throughput</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-200 mb-1">
                  Auto-Save Session Checkpoint Interval (Pause &amp; Resume Protection)
                </label>
                <select
                  value={draft.autoSaveSessionSeconds}
                  onChange={(e) =>
                    setDraft({ ...draft, autoSaveSessionSeconds: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                >
                  <option value={10}>Every 10 seconds</option>
                  <option value={15}>Every 15 seconds (Recommended)</option>
                  <option value={60}>Every 60 seconds</option>
                </select>
              </div>
            </div>
          )}

          {tab === 'safety' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="font-bold text-emerald-200">
                      Strict Kernel Read-Only Source Lock (`O_RDONLY` / `GENERIC_READ`)
                    </div>
                    <div className="text-[11px] text-emerald-100/75">
                      Permanently locked ON so NexusRescue can never write to or damage your source drive
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                  LOCKED ON
                </span>
              </div>

              <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer">
                <div>
                  <div className="font-semibold text-slate-200">
                    Same-Drive Anti-Overwrite Recovery Blocker
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Prevents accidentally saving recovered files onto the same drive being scanned
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.blockSameDriveRecovery}
                  onChange={(e) => setDraft({ ...draft, blockSameDriveRecovery: e.target.checked })}
                  className="w-4 h-4 accent-cyan-400"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="font-semibold text-slate-200">
                      Smart AI Media Header Repair During Export
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Automatically reconstructs damaged PNG/JPG/PDF/WAV/MP4 headers &amp; CRCs upon recovery
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.autoRepairOnRecovery}
                  onChange={(e) => setDraft({ ...draft, autoRepairOnRecovery: e.target.checked })}
                  className="w-4 h-4 accent-cyan-400"
                />
              </label>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-4">
              <div>
                <label className="block font-semibold text-slate-200 mb-2">
                  Dashboard Accent Theme
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      ['cyan', 'Cyber Cyan', 'border-cyan-400 bg-cyan-500/15 text-cyan-200'],
                      ['emerald', 'Forensic Emerald', 'border-emerald-400 bg-emerald-500/15 text-emerald-200'],
                      ['violet', 'Quantum Violet', 'border-violet-400 bg-violet-500/15 text-violet-200'],
                    ] as const
                  ).map(([val, title, activeCls]) => (
                    <button
                      key={val}
                      onClick={() => setDraft({ ...draft, accentTheme: val })}
                      className={`p-3 rounded-xl border font-semibold text-center transition ${
                        draft.accentTheme === val
                          ? activeCls
                          : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {title}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer">
                <div>
                  <div className="font-semibold text-slate-200">
                    Bilingual Roman-Urdu + English Helper Hints
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Displays helpful Roman-Urdu guidance alongside English forensic labels
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.bilingualHints}
                  onChange={(e) => setDraft({ ...draft, bilingualHints: e.target.checked })}
                  className="w-4 h-4 accent-cyan-400"
                />
              </label>
            </div>
          )}

          {tab === 'about' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-gradient-to-br from-cyan-950/50 via-slate-900 to-emerald-950/40 border border-cyan-500/30 p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <img src="./app-icon.png" alt="NexusRescue" className="w-12 h-12 rounded-xl" />
                  <div>
                    <h3 className="text-base font-bold text-white">
                      NexusRescue Pro v2.0 — Flagship Edition
                    </h3>
                    <p className="text-xs text-cyan-300 font-medium">
                      Created by Muaaz Iqbal • MI Softwares (`muaaz-iqbal/mi-softwears`)
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed pt-1">
                  Built for the public as a <strong>100% Free Forever, Unlimited Data Recovery Suite</strong> — no 500MB limits, no watermarks, and no commercial paywalls. Powered by a high-speed C++17 raw sector carving core paired with a modern React + TypeScript + Electron desktop architecture for Windows 10, Windows 11, Linux, and macOS.
                </p>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 pt-1">
                  <Heart className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                  <span>Free Public Software Initiative by Muaaz Iqbal</span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-1.5 font-mono text-[11px] text-slate-300">
                <div>Engine: {health?.engine.engineName || 'NexusRescue C++17 Native Core'}</div>
                <div>Platform: {health?.engine.platform || 'cross-platform'} ({health?.engine.arch || 'x64'})</div>
                <div>Supported File Systems: NTFS, FAT32, exFAT, ext4, APFS, RAW</div>
                <div>Windows Targets: Windows 10 &amp; Windows 11 x64 Setup (.exe) + Portable (.exe)</div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium"
          >
            Close
          </button>
          <button
            disabled={saving}
            onClick={handleApply}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-bold text-xs shadow-lg"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
};
