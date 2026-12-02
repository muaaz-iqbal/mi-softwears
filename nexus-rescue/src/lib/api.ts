import {
  AppSettings,
  CloneJob,
  DriveInfo,
  EngineHealthInfo,
  HexInspection,
  RecoveredFileItem,
  ScanMode,
  ScanSession,
  StandaloneRepairResult,
} from '../types/recovery';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const nexusApi = {
  getHealth: () => requestJson<EngineHealthInfo>('/api/health'),
  getSettings: () => requestJson<AppSettings>('/api/settings'),
  updateSettings: (partial: Partial<AppSettings>) =>
    requestJson<AppSettings>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(partial),
    }),

  listDrives: () => requestJson<DriveInfo[]>('/api/drives'),
  attachPath: (filePath: string, name?: string) =>
    requestJson<DriveInfo>('/api/drives/attach-path', {
      method: 'POST',
      body: JSON.stringify({ filePath, name }),
    }),
  uploadDiskImage: async (file: File): Promise<DriveInfo> => {
    const res = await fetch(
      `/api/drives/upload-raw?filename=${encodeURIComponent(file.name)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: file,
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || 'Failed to attach disk image');
    return data as DriveInfo;
  },
  repairStandaloneFile: async (file: File): Promise<StandaloneRepairResult> => {
    const res = await fetch(
      `/api/repair-standalone?filename=${encodeURIComponent(file.name)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: file,
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || 'Failed to repair media file');
    return data as StandaloneRepairResult;
  },
  standalonePreviewUrl: (token: string, download = false) =>
    `/api/repair-standalone/${encodeURIComponent(token)}${download ? '?download=1' : ''}`,
  resetLab: () => requestJson<DriveInfo[]>('/api/lab/reset', { method: 'POST' }),

  listSessions: () => requestJson<ScanSession[]>('/api/sessions'),
  deleteSession: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  startScan: (driveId: string, mode: ScanMode) =>
    requestJson<ScanSession>('/api/scans/start', {
      method: 'POST',
      body: JSON.stringify({ driveId, mode }),
    }),
  pauseScan: (sessionId: string) =>
    requestJson<ScanSession>(`/api/scans/${encodeURIComponent(sessionId)}/pause`, {
      method: 'POST',
    }),
  resumeScan: (sessionId: string) =>
    requestJson<ScanSession>(`/api/scans/${encodeURIComponent(sessionId)}/resume`, {
      method: 'POST',
    }),
  cancelScan: (sessionId: string) =>
    requestJson<ScanSession>(`/api/scans/${encodeURIComponent(sessionId)}/cancel`, {
      method: 'POST',
    }),

  previewUrl: (sessionId: string, fileId: string, bustCache = 0, download = false) =>
    `/api/sessions/${encodeURIComponent(sessionId)}/files/${encodeURIComponent(fileId)}/preview?v=${bustCache}${download ? '&download=1' : ''}`,

  inspectHex: (sessionId: string, fileId: string) =>
    requestJson<HexInspection>(
      `/api/sessions/${encodeURIComponent(sessionId)}/files/${encodeURIComponent(fileId)}/hex`
    ),

  repairFile: (sessionId: string, fileId: string) =>
    requestJson<{
      file: RecoveredFileItem;
      actions: string[];
      beforeHeaderHex: string;
      afterHeaderHex: string;
    }>(
      `/api/sessions/${encodeURIComponent(sessionId)}/files/${encodeURIComponent(fileId)}/repair`,
      { method: 'POST' }
    ),

  listClones: () => requestJson<CloneJob[]>('/api/clones'),
  startClone: (driveId: string, imageName?: string) =>
    requestJson<CloneJob>('/api/clones/start', {
      method: 'POST',
      body: JSON.stringify({ driveId, imageName }),
    }),

  recoverToFolder: (
    sessionId: string,
    fileIds: string[],
    destinationDir?: string,
    organizeByCategory = true
  ) =>
    requestJson<{
      destinationDir: string;
      reportPath: string;
      recoveredCount: number;
      items: Array<{ name: string; savedPath: string; size: number; sha256: string; autoRepaired: boolean }>;
    }>(`/api/sessions/${encodeURIComponent(sessionId)}/recover-folder`, {
      method: 'POST',
      body: JSON.stringify({ fileIds, destinationDir, organizeByCategory }),
    }),

  downloadRecoveryZip: async (sessionId: string, fileIds: string[], autoRepair = true) => {
    const res = await fetch(
      `/api/sessions/${encodeURIComponent(sessionId)}/recover-zip`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileIds, autoRepair }),
      }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error || 'Failed to generate recovery ZIP archive');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NexusRescue_Recovered_${fileIds.length}_Files.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, i);
  return `${val >= 100 || i === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[i]}`;
}

export function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0s';
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  if (m < 60) return `${m}m ${s}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}
