import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Binary,
  CheckCircle2,
  Download,
  Eye,
  FileCode2,
  Info,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { formatBytes, nexusApi } from '../lib/api';
import { HexInspection, RecoveredFileItem } from '../types/recovery';

interface FileInspectorProps {
  sessionId: string | null;
  file: RecoveredFileItem | null;
  bilingualHints: boolean;
  previewCacheBust: number;
  onRepairFile: (fileId: string) => Promise<void>;
  isRepairing: boolean;
}

export const FileInspector: React.FC<FileInspectorProps> = ({
  sessionId,
  file,
  bilingualHints,
  previewCacheBust,
  onRepairFile,
  isRepairing,
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'hex' | 'details'>('preview');
  const [hexData, setHexData] = useState<HexInspection | null>(null);
  const [loadingHex, setLoadingHex] = useState(false);

  useEffect(() => {
    if (!sessionId || !file || activeTab !== 'hex') return;
    let cancelled = false;
    setLoadingHex(true);
    nexusApi
      .inspectHex(sessionId, file.id)
      .then((res) => {
        if (!cancelled) setHexData(res);
      })
      .catch(() => {
        if (!cancelled) setHexData(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingHex(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId, file?.id, file?.repaired, activeTab, previewCacheBust]);

  if (!file || !sessionId) {
    return (
      <aside className="w-80 xl:w-96 bg-[#070c18]/90 border-l border-slate-800/80 p-5 flex flex-col items-center justify-center text-center shrink-0">
        <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-3">
          <Eye className="w-5 h-5 text-slate-500" />
        </div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Live Preview &amp; File Details
        </h3>
        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
          {bilingualHints
            ? 'Kisi bhi recovered file par click karein live photo/PDF/audio preview, raw hex bytes, aur AI Header Repair dekhne ke liye.'
            : 'Click any discovered file in the list to inspect its live binary preview, sector hex signature, and smart header repair options.'}
        </p>
      </aside>
    );
  }

  const isCorruptedUnrepaired = file.integrity === 'corrupted_header' && !file.repaired;
  const previewSrc = nexusApi.previewUrl(sessionId, file.id, previewCacheBust, false);
  const downloadSrc = nexusApi.previewUrl(sessionId, file.id, previewCacheBust, true);

  return (
    <aside className="w-80 xl:w-96 bg-[#070c18]/95 border-l border-slate-800/80 flex flex-col shrink-0 overflow-hidden">
      {/* Top File Header */}
      <div className="p-3.5 border-b border-slate-800/80">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-white truncate" title={file.name}>
              {file.name}
            </h3>
            <p className="text-[11px] text-slate-400 font-mono mt-0.5">
              .{file.ext.toUpperCase()} • {formatBytes(file.size)} • LBA #{file.sector}
            </p>
          </div>
          <a
            href={downloadSrc}
            download={file.name}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold flex items-center gap-1 shrink-0 transition"
            title="Recover & Download this single file immediately"
          >
            <Download className="w-3.5 h-3.5" />
            Save
          </a>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="mt-3 grid grid-cols-3 rounded-lg bg-slate-900 p-0.5 border border-slate-800 text-[11px] font-medium">
          <button
            onClick={() => setActiveTab('preview')}
            className={`py-1 rounded-md flex items-center justify-center gap-1 transition ${
              activeTab === 'preview' ? 'bg-slate-800 text-cyan-300 shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="w-3 h-3" /> Preview
          </button>
          <button
            onClick={() => setActiveTab('hex')}
            className={`py-1 rounded-md flex items-center justify-center gap-1 transition ${
              activeTab === 'hex' ? 'bg-slate-800 text-cyan-300 shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Binary className="w-3 h-3" /> Hex Bytes
          </button>
          <button
            onClick={() => setActiveTab('details')}
            className={`py-1 rounded-md flex items-center justify-center gap-1 transition ${
              activeTab === 'details' ? 'bg-slate-800 text-cyan-300 shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Info className="w-3 h-3" /> Details
          </button>
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {activeTab === 'preview' && (
          <>
            {/* Corrupted Header Repair Callout */}
            {isCorruptedUnrepaired ? (
              <div className="rounded-xl bg-amber-950/35 border border-amber-500/40 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-amber-200">
                      Damaged File Header Detected
                    </h4>
                    <p className="text-[11px] text-amber-100/80 mt-1 leading-relaxed">
                      {bilingualHints
                        ? 'Is file ke starting magic bytes ya CRC/xref corrupt ho chuke hain, lekin internal media data salamat hai. AI Header Repair se abhi theek karein!'
                        : 'Primary magic bytes or container checksums were overwritten on disk, but NexusRescue located intact internal payload blocks.'}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-slate-950/90 p-2 border border-slate-800 font-mono text-[10px] text-amber-300 break-all">
                  Current Header Hex: {file.signatureHex || '0000000000000000'}
                </div>

                <button
                  disabled={isRepairing}
                  onClick={() => onRepairFile(file.id)}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 transition disabled:opacity-50"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  {isRepairing ? 'Reconstructing Binary Header...' : 'Run Smart AI Header Repair'}
                </button>
              </div>
            ) : (
              /* Live Media Preview Canvas */
              <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                {file.category === 'photos' ? (
                  <div className="p-2 flex flex-col items-center">
                    <img
                      src={previewSrc}
                      alt={file.name}
                      className="max-h-60 w-auto rounded-lg object-contain border border-slate-800/80"
                    />
                  </div>
                ) : file.category === 'audio' ? (
                  <div className="p-5 flex flex-col items-center gap-3">
                    <div className="text-xs font-semibold text-amber-300">
                      Live Read-Only Audio Stream (.{file.ext.toUpperCase()})
                    </div>
                    <audio controls src={previewSrc} className="w-full h-9" />
                  </div>
                ) : file.ext === 'pdf' ? (
                  <div className="h-72 bg-slate-900">
                    <iframe
                      title={file.name}
                      src={previewSrc}
                      className="w-full h-full border-0"
                    />
                  </div>
                ) : file.category === 'videos' ? (
                  <div className="p-4 space-y-2 text-center">
                    <video
                      controls
                      src={previewSrc}
                      className="w-full max-h-48 rounded bg-black"
                    />
                    <p className="text-[10px] text-slate-400 font-mono">
                      ISO BMFF Container Verified (`ftyp` + `moov` + `mdat`)
                    </p>
                  </div>
                ) : (
                  <div className="p-5 text-center space-y-2">
                    <FileCode2 className="w-8 h-8 text-cyan-400 mx-auto" />
                    <div className="text-xs font-semibold text-slate-200">
                      Binary Container Verified (.{file.ext.toUpperCase()})
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Header Magic <span className="font-mono text-cyan-300">{file.signatureHex}</span> intact at sector #{file.sector}. Switch to <strong>Hex Bytes</strong> tab to inspect raw structure or click <strong>Save</strong> to extract.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* AI Header Repair Success Report */}
            {file.repaired && file.repairActions && (
              <div className="rounded-xl bg-emerald-950/30 border border-emerald-500/35 p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  Header Repaired &amp; Structure Restored!
                </div>
                <ul className="space-y-1 text-[11px] text-emerald-100/90">
                  {file.repairActions.map((act, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Quick Summary Facts */}
            <div className="rounded-xl bg-slate-900/60 border border-slate-800/80 p-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Recoverability</span>
                <span className="font-semibold text-emerald-300">{file.confidence}% Confidence</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Byte Offset</span>
                <span className="font-mono text-slate-200">
                  0x{file.offset.toString(16).toUpperCase()} ({file.offset.toLocaleString()} B)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Magic Signature</span>
                <span className="font-mono text-cyan-300 text-[11px]">
                  {file.signatureHex.slice(0, 16) || 'N/A'}
                </span>
              </div>
            </div>
          </>
        )}

        {activeTab === 'hex' && (
          <div className="space-y-3">
            {loadingHex ? (
              <div className="text-xs text-slate-400 text-center py-8">
                Reading raw sector bytes in O_RDONLY mode...
              </div>
            ) : hexData ? (
              <>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 mb-1.5">
                    Header Sector Slice (First 256 Bytes)
                  </div>
                  <div className="rounded-lg bg-slate-950 border border-slate-800 p-2 font-mono text-[10px] overflow-x-auto space-y-0.5">
                    {hexData.headerRows.map((r) => (
                      <div key={r.offsetHex} className="flex gap-2 whitespace-pre">
                        <span className="text-slate-500">{r.offsetHex}</span>
                        <span className="text-cyan-200">{r.hex}</span>
                        <span className="text-emerald-400">{r.ascii}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {hexData.footerRows.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1.5">
                      Footer / Trailer Signature Slice
                    </div>
                    <div className="rounded-lg bg-slate-950 border border-slate-800 p-2 font-mono text-[10px] overflow-x-auto space-y-0.5">
                      {hexData.footerRows.map((r) => (
                        <div key={r.offsetHex} className="flex gap-2 whitespace-pre">
                          <span className="text-slate-500">{r.offsetHex}</span>
                          <span className="text-slate-300">{r.hex}</span>
                          <span className="text-emerald-400">{r.ascii}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-xs text-slate-500 text-center py-6">
                Hex inspection unavailable for this item.
              </div>
            )}
          </div>
        )}

        {activeTab === 'details' && (
          <div className="rounded-xl bg-slate-900/60 border border-slate-800/80 divide-y divide-slate-800/70 text-xs">
            {[
              ['File Name', file.name],
              ['Category', file.category.toUpperCase()],
              ['MIME Type', file.mime],
              ['Exact Size', `${file.size.toLocaleString()} bytes (${formatBytes(file.size)})`],
              ['Start LBA Sector', `#${file.sector}`],
              ['Disk Byte Offset', `0x${file.offset.toString(16).toUpperCase()}`],
              ['Discovery Engine', file.source],
              ['Header Magic Hex', file.signatureHex || 'N/A'],
              ['Original Path', file.originalPath || 'Unallocated Raw Cluster'],
              ['Timestamp', new Date(file.modifiedAt).toLocaleString()],
            ].map(([label, value]) => (
              <div key={label} className="p-2.5 flex flex-col gap-0.5">
                <span className="text-[10px] uppercase tracking-wider text-slate-500">{label}</span>
                <span className="font-mono text-[11px] text-slate-200 break-all">{value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
