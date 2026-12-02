# NexusRescue Pro v2.0 — Desktop Package (`nexus-rescue/`)

This directory contains the complete source code, native C++17 sector carving engine, zero-dependency Node forensic server, Electron Windows 10/11 desktop shell, and React 18 UI for **NexusRescue Pro v2.0** (Flagship Software #1 of **MI Softwares** by **Muaaz Iqbal**).

For full documentation, architecture diagrams, and direct `.EXE` installer links, see the root repository [**README.md**](../README.md) or [**Official GitHub Releases**](https://github.com/muaaz-iqbal/mi-softwears/releases/latest).

## Quick Scripts

```bash
npm install
npm run build:engine      # Compiles engine/nexus_engine.cpp -> resources/bin/nexus_engine(.exe)
npm run build:web         # Builds Vite + React 18 + Tailwind CSS UI -> dist/
npm run build:electron    # Bundles zero-dependency dist-electron/main.cjs & preload.cjs (+ strict module audit)
npm run test:engine       # Runs automated carving, repair, clone, and ZIP verification suite
npm run dev               # Runs live forensic backend (:3847) + Vite UI (:5173)
npm run dist:win          # Packages Windows 10/11 NSIS Setup (.exe) & Portable (.exe)
npm run dist:linux        # Packages Linux AppImage & Debian (.deb)
```
