import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('nexusDesktop', {
  isElectron: true,
  platform: process.platform,
  selectRecoveryFolder: (): Promise<string | null> => ipcRenderer.invoke('nexus:select-folder'),
  selectDiskImage: (): Promise<string | null> => ipcRenderer.invoke('nexus:select-disk-image'),
  revealInFolder: (targetPath: string): Promise<boolean> =>
    ipcRenderer.invoke('nexus:reveal-in-folder', targetPath),
  relaunchAsAdmin: (): Promise<boolean> => ipcRenderer.invoke('nexus:relaunch-admin'),
  minimize: (): Promise<void> => ipcRenderer.invoke('nexus:window-minimize'),
  toggleMaximize: (): Promise<boolean> => ipcRenderer.invoke('nexus:window-maximize'),
  close: (): Promise<void> => ipcRenderer.invoke('nexus:window-close'),
});
