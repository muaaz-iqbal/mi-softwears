import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AttachImageModal } from './components/AttachImageModal';
import { DriveSidebar } from './components/DriveSidebar';
import { FileInspector } from './components/FileInspector';
import { ActiveAppView, NavRail } from './components/NavRail';
import { RecoveryModal } from './components/RecoveryModal';
import { RepairStudioView } from './components/RepairStudioView';
import { SavedSessionsView } from './components/SavedSessionsView';
import { ScanWorkspace } from './components/ScanWorkspace';
import { SettingsModal } from './components/SettingsModal';
import { SmartHealthModal } from './components/SmartHealthModal';
import { SystemDashboardView } from './components/SystemDashboardView';
import { TitleBar } from './components/TitleBar';
import { nexusApi } from './lib/api';
import {
  AppSettings,
  CloneJob,
  DriveInfo,
  EngineHealthInfo,
  RecoveredFileItem,
  ScanMode,
  ScanSession,
} from './types/recovery';

const DEFAULT_SETTINGS: AppSettings = {
  sectorAlignment: 512,
  readBufferKB: 1024,
  strictReadOnlyLock: true,
  blockSameDriveRecovery: true,
  autoCloneThreshold: 70,
  autoRepairOnRecovery: true,
  keepOriginalCorruptedCopy: false,
  autoSaveSessionSeconds: 15,
  accentTheme: 'cyan',
  bilingualHints: true,
};

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ActiveAppView>('dashboard');
  const [health, setHealth] = useState<EngineHealthInfo | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [selectedDriveId, setSelectedDriveId] = useState<string>('');
  const [sessions, setSessions] = useState<ScanSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [scanMode, setScanMode] = useState<ScanMode>('deep');

  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [previewCacheBust, setPreviewCacheBust] = useState<number>(1);
  const [isRepairing, setIsRepairing] = useState(false);

  const [cloneJobs, setCloneJobs] = useState<CloneJob[]>([]);
  const [smartModalOpen, setSmartModalOpen] = useState(false);
  const [smartModalDriveId, setSmartModalDriveId] = useState<string>('');
  const [recoveryModalOpen, setRecoveryModalOpen] = useState(false);
  const [attachModalOpen, setAttachModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'ok' | 'err' } | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'ok' | 'err' = 'info') => {
    setToast({ text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4200);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [h, st, dr, ss, cl] = await Promise.all([
        nexusApi.getHealth(),
        nexusApi.getSettings(),
        nexusApi.listDrives(),
        nexusApi.listSessions(),
        nexusApi.listClones(),
      ]);
      setHealth(h);
      setSettings(st);
      setDrives(dr);
      setSessions(ss);
      setCloneJobs(cl);
      setSelectedDriveId((prev) => (prev && dr.some((d) => d.id === prev) ? prev : dr[0]?.id || ''));
    } catch (e) {
      showToast((e as Error).message, 'err');
    }
  }, [showToast]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  // Subscribe to Live SSE Stream from Engine Server
  useEffect(() => {
    const es = new EventSource('/api/events');

    es.addEventListener('session_update', (ev) => {
      try {
        const updated = JSON.parse((ev as MessageEvent).data) as ScanSession;
        setSessions((prev) => {
          const idx = prev.findIndex((s) => s.id === updated.id);
          if (idx === -1) return [updated, ...prev];
          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        });

        if (updated.files.length > 0) {
          setSelectedFileId((cur) => cur || updated.files[0].id);
        }
      } catch {
        // ignore malformed event
      }
    });

    es.addEventListener('clone_update', (ev) => {
      try {
        const job = JSON.parse((ev as MessageEvent).data) as CloneJob;
        setCloneJobs((prev) => {
          const idx = prev.findIndex((j) => j.id === job.id);
          if (idx === -1) return [...prev, job];
          const copy = [...prev];
          copy[idx] = job;
          return copy;
        });
        if (job.status === 'completed') {
          void nexusApi.listDrives().then(setDrives);
          showToast('Safe byte-to-byte .IMG clone verified with SHA-256 & mounted!', 'ok');
        }
      } catch {
        // ignore
      }
    });

    return () => {
      es.close();
    };
  }, [showToast]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || null,
    [sessions, activeSessionId]
  );

  const selectedDrive = useMemo(
    () => drives.find((d) => d.id === selectedDriveId),
    [drives, selectedDriveId]
  );

  const selectedFile = useMemo<RecoveredFileItem | null>(() => {
    if (!activeSession || !selectedFileId) return null;
    return activeSession.files.find((f) => f.id === selectedFileId) || null;
  }, [activeSession, selectedFileId]);

  const handleSelectDrive = (driveId: string) => {
    setSelectedDriveId(driveId);
    const drv = drives.find((d) => d.id === driveId);
    if (drv?.kind === 'trash') {
      setScanMode('quick');
    } else {
      setScanMode('deep');
    }
    const existing = sessions.find((s) => s.driveId === driveId);
    if (existing) {
      setActiveSessionId(existing.id);
      setSelectedFileId(existing.files[0]?.id || null);
      setCheckedIds(new Set(existing.files.map((f) => f.id)));
    } else {
      setActiveSessionId(null);
      setSelectedFileId(null);
      setCheckedIds(new Set());
    }
  };

  const launchScanForDrive = async (driveId: string, mode: ScanMode) => {
    try {
      setSelectedDriveId(driveId);
      setScanMode(mode);
      setSelectedFileId(null);
      setCheckedIds(new Set());
      setActiveView('scanner');
      const s = await nexusApi.startScan(driveId, mode);
      setSessions((prev) => [s, ...prev.filter((x) => x.id !== s.id)]);
      setActiveSessionId(s.id);
      showToast(
        `Started ${mode === 'deep' ? 'Deep Sector Raw Carving' : 'Quick Metadata/Trash'} scan in Read-Only mode`,
        'info'
      );
    } catch (e) {
      showToast((e as Error).message, 'err');
    }
  };

  const handleStartScan = async () => {
    if (!selectedDriveId) return;
    await launchScanForDrive(selectedDriveId, scanMode);
  };

  useEffect(() => {
    if (!activeSession) return;
    if (activeSession.status === 'completed' && checkedIds.size === 0 && activeSession.files.length > 0) {
      setCheckedIds(new Set(activeSession.files.map((f) => f.id)));
    }
  }, [activeSession?.status, activeSession?.files.length]);

  const handlePauseScan = async () => {
    if (!activeSession) return;
    try {
      const paused = await nexusApi.pauseScan(activeSession.id);
      setSessions((prev) => prev.map((s) => (s.id === paused.id ? paused : s)));
      showToast('Scan paused & session checkpoint saved to disk (.nxsession)', 'ok');
    } catch (e) {
      showToast((e as Error).message, 'err');
    }
  };

  const handleResumeScan = async (targetSession = activeSession) => {
    if (!targetSession) return;
    try {
      setActiveView('scanner');
      setActiveSessionId(targetSession.id);
      setSelectedDriveId(targetSession.driveId);
      const resumed = await nexusApi.resumeScan(targetSession.id);
      setSessions((prev) => prev.map((s) => (s.id === resumed.id ? resumed : s)));
      showToast('Resumed scan from exact saved byte sector offset!', 'info');
    } catch (e) {
      showToast((e as Error).message, 'err');
    }
  };

  const handleCancelScan = async () => {
    if (!activeSession) return;
    const cancelled = await nexusApi.cancelScan(activeSession.id);
    setSessions((prev) => prev.map((s) => (s.id === cancelled.id ? cancelled : s)));
  };

  const handleDeleteSession = async (sessionId: string) => {
    await nexusApi.deleteSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      setSelectedFileId(null);
    }
  };

  const handleToggleCheck = (fileId: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  };

  const handleToggleCheckAll = (ids: string[]) => {
    setCheckedIds((prev) => {
      const allSelected = ids.every((id) => prev.has(id));
      const next = new Set(prev);
      if (allSelected) {
        ids.forEach((id) => next.delete(id));
      } else {
        ids.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleRepairFile = async (fileId: string) => {
    if (!activeSession) return;
    setIsRepairing(true);
    try {
      const res = await nexusApi.repairFile(activeSession.id, fileId);
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, files: s.files.map((f) => (f.id === fileId ? res.file : f)) }
            : s
        )
      );
      setPreviewCacheBust((n) => n + 1);
      showToast(`Header repaired! ${res.actions[0]}`, 'ok');
    } catch (e) {
      showToast((e as Error).message, 'err');
    } finally {
      setIsRepairing(false);
    }
  };

  const handleStartClone = async (driveId: string, customName?: string) => {
    const job = await nexusApi.startClone(driveId, customName);
    setCloneJobs((prev) => [...prev, job]);
    showToast('Started Strict Read-Only byte-to-byte .IMG clone...', 'info');
  };

  const handleScanClonedDrive = async (clonedPath: string) => {
    const updatedDrives = await nexusApi.listDrives();
    setDrives(updatedDrives);
    const match = updatedDrives.find((d) => d.sourcePath === clonedPath);
    if (match) {
      setSmartModalOpen(false);
      await launchScanForDrive(match.id, 'deep');
    }
  };

  const selectedFilesForRecovery = useMemo(() => {
    if (!activeSession) return [];
    return activeSession.files.filter((f) => checkedIds.has(f.id));
  }, [activeSession, checkedIds]);

  const anyScanRunning = sessions.some((s) => s.status === 'scanning');

  return (
    <div className="h-screen w-screen flex flex-col bg-[#040711] text-slate-100 overflow-hidden">
      {/* Top Desktop Application Chrome */}
      <TitleBar
        health={health}
        activeAccent={settings.accentTheme}
        onOpenSmartClone={() => {
          setSmartModalDriveId(selectedDriveId);
          setSmartModalOpen(true);
        }}
        onOpenAttachImage={() => setAttachModalOpen(true)}
        onOpenSettings={() => setSettingsModalOpen(true)}
      />

      {/* Main Desktop Shell: Left App Rail + Active Studio View */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <NavRail
          activeView={activeView}
          activeScanRunning={anyScanRunning}
          savedSessionCount={sessions.length}
          onChangeView={setActiveView}
          onOpenSmartClone={() => {
            setSmartModalDriveId(selectedDriveId);
            setSmartModalOpen(true);
          }}
          onOpenSettings={() => setSettingsModalOpen(true)}
        />

        {activeView === 'dashboard' && (
          <SystemDashboardView
            drives={drives}
            health={health}
            bilingualHints={settings.bilingualHints}
            onLaunchScan={(dId, m) => void launchScanForDrive(dId, m)}
            onOpenSmartClone={(dId) => {
              setSmartModalDriveId(dId);
              setSmartModalOpen(true);
            }}
            onOpenAttachImage={() => setAttachModalOpen(true)}
            onOpenRepairStudio={() => setActiveView('repair')}
            onRefreshDrives={() => void refreshAll()}
          />
        )}

        {activeView === 'scanner' && (
          <div className="flex-1 flex min-w-0 overflow-hidden">
            <DriveSidebar
              drives={drives}
              selectedDriveId={selectedDriveId}
              sessions={sessions}
              activeSessionId={activeSessionId}
              bilingualHints={settings.bilingualHints}
              onSelectDrive={handleSelectDrive}
              onRefreshDrives={refreshAll}
              onSelectSession={(s) => {
                setActiveSessionId(s.id);
                setSelectedDriveId(s.driveId);
                setSelectedFileId(s.files[0]?.id || null);
                setCheckedIds(new Set(s.files.map((f) => f.id)));
              }}
              onResumeSession={(s) => void handleResumeScan(s)}
              onDeleteSession={(id) => void handleDeleteSession(id)}
              onOpenSmartModal={(dId) => {
                setSmartModalDriveId(dId);
                setSmartModalOpen(true);
              }}
            />

            <ScanWorkspace
              drive={selectedDrive}
              session={activeSession}
              scanMode={scanMode}
              selectedFileId={selectedFileId}
              checkedIds={checkedIds}
              bilingualHints={settings.bilingualHints}
              previewCacheBust={previewCacheBust}
              onChangeScanMode={setScanMode}
              onStartScan={() => void handleStartScan()}
              onPauseScan={() => void handlePauseScan()}
              onResumeScan={() => void handleResumeScan()}
              onCancelScan={() => void handleCancelScan()}
              onSelectFile={(f) => setSelectedFileId(f.id)}
              onToggleCheck={handleToggleCheck}
              onToggleCheckAll={handleToggleCheckAll}
              onOpenRecoveryModal={() => setRecoveryModalOpen(true)}
              onOpenSmartClone={() => {
                setSmartModalDriveId(selectedDriveId);
                setSmartModalOpen(true);
              }}
            />

            <FileInspector
              sessionId={activeSession?.id || null}
              file={selectedFile}
              bilingualHints={settings.bilingualHints}
              previewCacheBust={previewCacheBust}
              onRepairFile={handleRepairFile}
              isRepairing={isRepairing}
            />
          </div>
        )}

        {activeView === 'repair' && <RepairStudioView />}

        {activeView === 'sessions' && (
          <SavedSessionsView
            sessions={sessions}
            onOpenSession={(s) => {
              setActiveSessionId(s.id);
              setSelectedDriveId(s.driveId);
              setSelectedFileId(s.files[0]?.id || null);
              setCheckedIds(new Set(s.files.map((f) => f.id)));
              setActiveView('scanner');
            }}
            onResumeSession={(s) => void handleResumeScan(s)}
            onDeleteSession={(id) => void handleDeleteSession(id)}
          />
        )}
      </div>

      {/* Bottom Desktop Status Bar */}
      <footer className="h-7 bg-[#050914] border-t border-slate-800/80 px-3.5 flex items-center justify-between text-[11px] text-slate-400 shrink-0 select-none">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Ready • Read-Only Hardware Shield Active
          </span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:inline font-mono text-[10px] text-slate-400">
            32+ Carving Signatures (JPG, PNG, MP4, MOV, PDF, DOCX, XLSX, WAV, SQLite, ZIP, RAR)
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="text-cyan-300 font-semibold">NexusRescue Pro v2.0 • 100% Free Forever</span>
          <span className="text-slate-600">•</span>
          <span className="text-slate-300">MI Softwares by Muaaz Iqbal</span>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-10 right-5 z-50 px-4 py-2.5 rounded-xl border text-xs font-medium shadow-2xl transition ${
            toast.tone === 'err'
              ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
              : toast.tone === 'ok'
                ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
                : 'bg-slate-900/95 border-cyan-500/40 text-cyan-100'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Modals */}
      <SmartHealthModal
        open={smartModalOpen}
        drives={drives}
        initialDriveId={smartModalDriveId || selectedDriveId}
        cloneJobs={cloneJobs}
        onClose={() => setSmartModalOpen(false)}
        onStartClone={handleStartClone}
        onScanClonedDrive={(p) => void handleScanClonedDrive(p)}
      />

      <RecoveryModal
        open={recoveryModalOpen}
        session={activeSession}
        selectedFiles={selectedFilesForRecovery}
        onClose={() => setRecoveryModalOpen(false)}
        onRecoveredRefresh={() => {
          setPreviewCacheBust((n) => n + 1);
          void nexusApi.listSessions().then(setSessions);
        }}
      />

      <AttachImageModal
        open={attachModalOpen}
        onClose={() => setAttachModalOpen(false)}
        onAttached={(drv) => {
          setDrives((prev) => [...prev.filter((d) => d.id !== drv.id), drv]);
          setSelectedDriveId(drv.id);
          setActiveView('scanner');
          showToast(`Mounted read-only image: ${drv.name}`, 'ok');
        }}
        onResetLab={async () => {
          const fresh = await nexusApi.resetLab();
          setDrives(fresh);
          showToast('Rebuilt fresh FAT32 & NTFS forensic test drives!', 'ok');
        }}
      />

      <SettingsModal
        open={settingsModalOpen}
        settings={settings}
        health={health}
        onClose={() => setSettingsModalOpen(false)}
        onSave={async (partial) => {
          const updated = await nexusApi.updateSettings(partial);
          setSettings(updated);
          showToast('Saved NexusRescue engine & UI preferences', 'ok');
        }}
      />
    </div>
  );
};
