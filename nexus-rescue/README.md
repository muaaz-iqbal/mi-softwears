# NexusRescue v1.0 — Data Recovery & Forensic Suite

**Part of MI Softwares by Muaaz Iqbal** • *100% Free Forever Edition*

## Architecture Overview

- **`engine/nexus_engine.cpp`** — Cross-platform **C++17** native binary (`Win32` `CreateFileW(GENERIC_READ)` + `POSIX` `open(O_RDONLY)`) providing strict kernel-level read-only raw sector access, filesystem boot-sector/superblock inspection (`NTFS`, `FAT32`, `exFAT`, `ext4`, `APFS`), FAT32 `0xE5` deleted entry discovery, 32+ magic-byte & secondary-marker file carving, and resilient byte-to-byte `.img` disk cloning.
- **`server/`** — Forensic session manager, Windows 10/11 `$Recycle.Bin` (`$I`/`$R`) parser, binary media header & CRC/`xref` repair engine (`mediaRepair.ts`), built-in real binary `.img` Forensic Test Lab (`forensicLab.ts`), and SSE real-time telemetry controller.
- **`electron/`** — Native desktop shell (`BrowserWindow`, custom titlebar controls, native Windows Explorer folder/image pickers, `%APPDATA%` safe runtime storage) configured via `electron-builder.yml` for **Windows 10/11 NSIS Setup `.exe`** and **Portable `.exe`**.
- **`src/`** — Modern obsidian dark-mode 3-panel dashboard built with **React 18, TypeScript, Vite, and Tailwind CSS**.

## Scripts

```bash
npm run build:icons     # Generate multi-DPI build/icon.ico & build/icon.png
npm run build:engine    # Compile C++17 native engine (nexus_engine / nexus_engine.exe)
npm run test:engine     # Run end-to-end carving, pause/resume, repair & clone self-test
npm run dev             # Start backend engine + Vite UI dev server
npm run electron:dev    # Launch native Electron desktop app in development
npm run dist:win        # Package Windows 10/11 Setup .exe + Portable .exe in release/
npm run dist:linux      # Package Linux .AppImage + .deb in release/
```
