import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createNexusHttpServer } from '../server/index';

const APP_ID = 'com.muaaziqbal.misoftwares.nexusrescue';
if (process.platform === 'win32') {
  app.setAppUserModelId(APP_ID);
}

let mainWindow: BrowserWindow | null = null;
let localServer: http.Server | null = null;

function findExistingPath(candidates: string[]): string {
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

function resolveDistDir(): string {
  return findExistingPath([
    path.resolve(__dirname, '..', 'dist'),
    path.resolve(__dirname, '..', '..', 'dist'),
  ]);
}

function resolveAppIcon(): string {
  const iconFile = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  const resPath = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
  const candidates = [
    ...(resPath ? [path.join(resPath, 'bin', iconFile), path.join(resPath, iconFile)] : []),
    path.resolve(__dirname, '..', 'build', iconFile),
    path.resolve(__dirname, '..', '..', 'build', iconFile),
  ];
  return findExistingPath(candidates);
}

async function startEmbeddedServer(): Promise<number> {
  process.env.NEXUS_USER_DATA_DIR = app.getPath('userData');
  const distPath = resolveDistDir();
  const { server } = createNexusHttpServer({ staticDistDir: distPath });

  return new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => {
      localServer = server;
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        resolve(addr.port);
      } else {
        reject(new Error('Failed to bind embedded NexusRescue engine server'));
      }
    });
    server.on('error', reject);
  });
}

async function createMainWindow() {
  const port = await startEmbeddedServer();
  const iconPath = resolveAppIcon();

  mainWindow = new BrowserWindow({
    width: 1460,
    height: 920,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: '#040711',
    title: 'NexusRescue Pro v2.0 — Forensic Data Recovery Suite (MI Softwares)',
    icon: iconPath,
    frame: false,
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  const devUrl = process.env.ELECTRON_DEV_URL;
  if (devUrl) {
    await mainWindow.loadURL(devUrl);
  } else {
    await mainWindow.loadURL(`http://127.0.0.1:${port}/`);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Single-Instance Lock so clicking Desktop Shortcut focuses existing window cleanly
const gotSingleLock = app.requestSingleInstanceLock();
if (!gotSingleLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  // Native Desktop IPC Handlers
  ipcMain.handle('nexus:select-folder', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Safe Destination Folder for Recovered Files',
      properties: ['openDirectory', 'createDirectory'],
    });
    return res.canceled || res.filePaths.length === 0 ? null : res.filePaths[0];
  });

  ipcMain.handle('nexus:select-disk-image', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Attach Raw Disk Image (.img, .dd, .iso, .raw, .vhd)',
      properties: ['openFile'],
      filters: [
        { name: 'Disk Images', extensions: ['img', 'dd', 'iso', 'raw', 'bin', 'vhd'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    return res.canceled || res.filePaths.length === 0 ? null : res.filePaths[0];
  });

  ipcMain.handle('nexus:reveal-in-folder', async (_ev, targetPath: string) => {
    if (targetPath) {
      shell.showItemInFolder(targetPath);
      return true;
    }
    return false;
  });

  ipcMain.handle('nexus:relaunch-admin', async () => {
    if (process.platform !== 'win32') return false;
    try {
      const exe = process.execPath.replace(/'/g, "''");
      const child = spawn(
        'powershell.exe',
        ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', `Start-Process -FilePath '${exe}' -Verb RunAs`],
        { detached: true, stdio: 'ignore' }
      );
      child.unref();
      setTimeout(() => app.quit(), 400);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('nexus:window-minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('nexus:window-maximize', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
      return false;
    }
    mainWindow.maximize();
    return true;
  });

  ipcMain.handle('nexus:window-close', () => {
    mainWindow?.close();
  });

  app.whenReady().then(() => {
    void createMainWindow().catch((err) => {
      dialog.showErrorBox('NexusRescue Startup Notice', String((err as Error)?.message || err));
    });
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        void createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (localServer) {
      localServer.close();
      localServer = null;
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
