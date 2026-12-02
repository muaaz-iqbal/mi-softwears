import React, { useState } from 'react';
import { Disc, FolderOpen, RefreshCw, Upload, X } from 'lucide-react';
import { nexusApi } from '../lib/api';
import { DriveInfo } from '../types/recovery';

interface AttachImageModalProps {
  open: boolean;
  onClose: () => void;
  onAttached: (drive: DriveInfo) => void;
  onResetLab: () => Promise<void>;
}

export const AttachImageModal: React.FC<AttachImageModalProps> = ({
  open,
  onClose,
  onAttached,
  onResetLab,
}) => {
  const [filePath, setFilePath] = useState('');
  const [customName, setCustomName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const isElectron = Boolean(window.nexusDesktop?.isElectron);

  const handlePickNative = async () => {
    if (!window.nexusDesktop) return;
    const chosen = await window.nexusDesktop.selectDiskImage();
    if (chosen) setFilePath(chosen);
  };

  const handleAttachPath = async () => {
    if (!filePath.trim()) return;
    setError(null);
    setBusy(true);
    try {
      const drive = await nexusApi.attachPath(filePath.trim(), customName.trim() || undefined);
      onAttached(drive);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const drive = await nexusApi.uploadDiskImage(file);
      onAttached(drive);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#080e1e] border border-slate-700/80 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
              <Disc className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Mount Raw Disk Image (.IMG / .DD / .ISO / .VHD)
              </h2>
              <p className="text-xs text-slate-400">
                Attach any byte-level image or partition dump in Strict Read-Only Mode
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

        <div className="p-5 space-y-4 text-xs">
          {/* Upload Image File */}
          <label className="block rounded-xl border-2 border-dashed border-slate-700 hover:border-cyan-500/50 bg-slate-900/50 p-4 text-center cursor-pointer transition">
            <Upload className="w-6 h-6 text-cyan-400 mx-auto mb-1.5" />
            <div className="font-semibold text-slate-200">
              Click to Attach Disk Image or Corrupted Media File
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Supports `.img`, `.dd`, `.iso`, `.raw`, `.bin`, `.vhd` up to 512 MB via browser or unlimited via path below
            </div>
            <input type="file" className="hidden" onChange={handleFileUpload} disabled={busy} />
          </label>

          {/* Local Path Input */}
          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Or Attach Local Device / Disk Image Path Directly
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={filePath}
                onChange={(e) => setFilePath(e.target.value)}
                placeholder={
                  isElectron ? 'e.g. D:\\Backups\\usb_dump.img or \\\\.\\PhysicalDrive1' : '/path/to/disk.img'
                }
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
              />
              {isElectron && (
                <button
                  onClick={handlePickNative}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-cyan-400" />
                  Browse
                </button>
              )}
            </div>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Optional label (e.g. Formatted SD Card 64GB)"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder:text-slate-500 focus:outline-none"
            />
            <button
              disabled={busy || !filePath.trim()}
              onClick={handleAttachPath}
              className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition disabled:opacity-40"
            >
              Mount Read-Only Source
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-950/40 border border-rose-500/40 p-2.5 text-rose-200">
              {error}
            </div>
          )}

          {/* Reset Forensic Test Lab */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              Recreate fresh FAT32 &amp; NTFS Forensic Test Drives?
            </span>
            <button
              onClick={async () => {
                setBusy(true);
                await onResetLab();
                setBusy(false);
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
              Rebuild Test Lab
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
