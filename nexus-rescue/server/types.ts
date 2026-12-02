export type FileSystemType = 'NTFS' | 'FAT32' | 'exFAT' | 'ext4' | 'APFS' | 'RAW';

export type DriveKind = 'internal' | 'usb' | 'sd_card' | 'disk_image' | 'trash';

export type SmartStatus = 'HEALTHY' | 'WARNING' | 'CRITICAL';

export interface SmartAttribute {
  id: number;
  name: string;
  current: number;
  worst: number;
  threshold: number;
  rawValue: string;
  status: 'ok' | 'warn' | 'critical';
}

export interface SmartHealthReport {
  overallScore: number; // 0..100
  status: SmartStatus;
  temperatureC: number;
  powerOnHours: number;
  reallocatedSectors: number;
  pendingSectors: number;
  uncorrectableSectors: number;
  readErrorRate: number;
  wearLevelPercent: number;
  recommendation: string;
  cloneRecommended: boolean;
  attributes: SmartAttribute[];
}

export interface DriveInfo {
  id: string;
  name: string;
  model: string;
  serial: string;
  kind: DriveKind;
  fsType: FileSystemType;
  mountPath: string;
  sourcePath: string;
  sizeBytes: number;
  freeBytes: number;
  readOnlyLocked: boolean;
  isVirtualLab?: boolean;
  smart: SmartHealthReport;
}

export type FileCategory =
  | 'photos'
  | 'videos'
  | 'audio'
  | 'documents'
  | 'archives'
  | 'databases'
  | 'other';

export type ScanMode = 'quick' | 'deep';

export interface RecoveredFileItem {
  id: string;
  name: string;
  originalPath?: string;
  ext: string;
  category: FileCategory;
  mime: string;
  offset: number;
  size: number;
  sector: number;
  source: 'recycle_bin' | 'deleted_entry' | 'raw_carve' | 'corrupted_carve';
  integrity: 'intact' | 'high' | 'corrupted_header';
  confidence: number; // 0..100
  repairable: boolean;
  repaired?: boolean;
  repairedPath?: string;
  repairActions?: string[];
  signatureHex: string;
  modifiedAt: string;
}

export type ScanStatus = 'idle' | 'scanning' | 'paused' | 'completed' | 'cancelled' | 'error';

export interface SectorBlockState {
  index: number;
  state: 'unscanned' | 'scanned' | 'file_hit' | 'corrupted_hit' | 'bad_sector';
}

export interface ScanSession {
  id: string;
  driveId: string;
  driveName: string;
  sourcePath: string;
  fsType: FileSystemType;
  mode: ScanMode;
  status: ScanStatus;
  startedAt: string;
  updatedAt: string;
  scannedBytes: number;
  totalBytes: number;
  speedMBps: number;
  elapsedSeconds: number;
  etaSeconds: number;
  badSectors: number;
  sectorStride: number;
  sectorBlocks: SectorBlockState[];
  files: RecoveredFileItem[];
  errorMessage?: string;
}

export interface CloneJob {
  id: string;
  driveId: string;
  driveName: string;
  sourcePath: string;
  destinationPath: string;
  mapFilePath: string;
  status: 'cloning' | 'paused' | 'completed' | 'error';
  clonedBytes: number;
  totalBytes: number;
  speedMBps: number;
  badSectors: number;
  sha256?: string;
  fingerprint64?: string;
  startedAt: string;
  completedAt?: string;
  errorMessage?: string;
}

export interface AppSettings {
  sectorAlignment: 512 | 4096 | 64;
  readBufferKB: 256 | 1024 | 4096;
  strictReadOnlyLock: boolean;
  blockSameDriveRecovery: boolean;
  autoCloneThreshold: number;
  autoRepairOnRecovery: boolean;
  keepOriginalCorruptedCopy: boolean;
  autoSaveSessionSeconds: number;
  accentTheme: 'cyan' | 'emerald' | 'violet';
  bilingualHints: boolean;
}
