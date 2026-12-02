import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createNexusApiApp } from '../server/index';

let mainWindow: BrowserWindow | null = null;
let localServer: http.Server | null = null;

async function startEmbeddedServer(): Promise<number> {
  process.env.NEXUS_USER_DATA_DIR = app.getPath('userData');
  const { app: apiApp } = createNexusApiApp();

  // In packaged production mode, also serve the compiled React UI from dist/
  const distPath = path.resolve(__dirname, '..', '..', 'dist');
  apiApp.use(express.static(distPath));
  apiApp.use((req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });

  return new Promise((resolve, reject) => {
    const server = apiApp.listen(0, '127.0.0.1', () => {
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
  const iconPath = path.resolve(
    __dirname,
    '..',
    '..',
    'build',
    process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  );

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: '#050811',
    title: 'NexusRescue — Data Recovery & Forensic Suite (MI Softwares)',
    icon: iconPath,
    frame: false,
    titleBarStyle: 'hidden',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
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

// Native Desktop IPC Handlers (Folder Picker, Disk Image Picker, Explorer Reveal, Window Controls)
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
  void createMainWindow();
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
