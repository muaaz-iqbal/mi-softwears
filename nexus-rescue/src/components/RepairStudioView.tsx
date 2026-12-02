import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileWarning,
  Sparkles,
  Upload,
  Wrench,
} from 'lucide-react';
import { formatBytes, nexusApi } from '../lib/api';
import { StandaloneRepairResult } from '../types/recovery';

export const RepairStudioView: React.FC = () => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StandaloneRepairResult | null>(null);

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const out = await nexusApi.repairStandaloneFile(file);
      setResult(out);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#040711] p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#0b152c] to-[#081b24] border border-cyan-500/30 p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
            <Wrench className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">
              Smart AI Media &amp; Document Header Repair Studio
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Drop any corrupted `.PNG`, `.JPG`, `.PDF`, `.WAV`, `.AVI`, or `.MP4` file directly from your computer. NexusRescue reconstructs broken magic bytes, recalculates chunk CRC32 checksums, and rebuilds PDF `xref` tables automatically.
            </p>
          </div>
        </div>

        {/* Upload Dropzone */}
        <label className="block rounded-2xl border-2 border-dashed border-slate-700 hover:border-cyan-400/60 bg-slate-900/40 hover:bg-slate-900/70 p-10 text-center cursor-pointer transition">
          <Upload className="w-10 h-10 text-cyan-400 mx-auto mb-3" />
          <div className="text-sm font-bold text-white">
            {busy ? 'Analyzing & Reconstructing Binary Header...' : 'Click to Choose a Corrupted Photo, Video, Audio, or PDF File'}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Supports PNG, JPG/JPEG, PDF, MP4/MOV, WAV, AVI, WEBP — Original file is never modified
          </p>
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.pdf,.wav,.mp4,.mov,.avi,.webp"
            className="hidden"
            onChange={handleSelectFile}
            disabled={busy}
          />
        </label>

        {error && (
          <div className="rounded-xl bg-rose-950/40 border border-rose-500/40 p-4 text-xs text-rose-200 flex items-center gap-2">
            <FileWarning className="w-4 h-4 text-rose-400 shrink-0" />
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-2xl bg-slate-900/75 border border-emerald-500/35 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">{result.fileName}</h3>
                  <p className="text-xs text-slate-400">
                    Output Size: {formatBytes(result.size)} • Format: .{result.ext.toUpperCase()}
                  </p>
                </div>
              </div>

              <a
                href={nexusApi.standalonePreviewUrl(result.id, true)}
                download={result.fileName}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg"
              >
                <Download className="w-4 h-4" />
                Download Repaired File
              </a>
            </div>

            {/* Repair Actions */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2 text-xs">
              <div className="font-bold text-emerald-300">Forensic Reconstruction Steps</div>
              {result.actions.map((act, idx) => (
                <div key={idx} className="flex items-start gap-2 text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{act}</span>
                </div>
              ))}
              <div className="pt-2 grid grid-cols-1 md:grid-cols-2 gap-2 font-mono text-[10px]">
                <div className="p-2 rounded bg-slate-900 border border-slate-800 text-amber-300 break-all">
                  BEFORE HEX: {result.beforeHeaderHex}
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800 text-emerald-300 break-all">
                  AFTER HEX: {result.afterHeaderHex}
                </div>
              </div>
            </div>

            {/* Live Repaired Preview */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex justify-center">
              {['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(result.ext) ? (
                <img
                  src={nexusApi.standalonePreviewUrl(result.id, false)}
                  alt={result.fileName}
                  className="max-h-72 rounded-lg object-contain"
                />
              ) : result.ext === 'pdf' ? (
                <iframe
                  title={result.fileName}
                  src={nexusApi.standalonePreviewUrl(result.id, false)}
                  className="w-full h-80 border-0 rounded"
                />
              ) : result.ext === 'wav' ? (
                <audio controls src={nexusApi.standalonePreviewUrl(result.id, false)} className="w-full" />
              ) : (
                <div className="text-xs text-slate-400">
                  Binary structure verified — click Download Repaired File above to save.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
