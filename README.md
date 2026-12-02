# MI Softwares — Open & Free Public Software Suite

**Created & Maintained by Muaaz Iqbal** (`muaaz-iqbal/mi-softwears`)

Welcome to **MI Softwares** — an open initiative dedicated to building industry-grade, 100% free desktop utilities for everyone, with **zero paywalls, zero recovery size caps, and zero bloatware**.

---

## Flagship Software #1: **NexusRescue v1.0**
> **Cross-Platform Forensic Data Recovery, Raw Magic-Byte File Carving, S.M.A.R.T. Disk Health & Safe `.IMG` Disk Cloning Desktop Suite** *(Windows 10 / Windows 11 `.exe`, Linux, & macOS)*

### Core Capabilities
1. **Multi-Mode Forensic Scanning**
   - **Quick Scan:** Instant recovery of deleted files from Windows 10/11 `$Recycle.Bin` (`$I` UTF-16LE metadata + `$R` payload parser), Linux/macOS Trash, and deleted FAT32 (`0xE5`) / NTFS directory entries.
   - **Deep Sector-by-Sector Raw File Carving:** Scans formatted, corrupted, or unallocated `RAW` USB flash drives, SD cards, external HDDs, and NVMe SSDs using magic-byte header/footer & container-length parsing across **32+ file formats** (`.jpg`, `.png`, `.webp`, `.gif`, `.mp4`, `.mov`, `.avi`, `.wav`, `.mp3`, `.pdf`, `.docx`, `.xlsx`, `.pptx`, `.sqlite`, `.zip`, `.rar`, `.7z`, and more) — plus **secondary structural detection** to locate files even when their starting header bytes are damaged!
2. **Broad File System Support**
   - Native boot-sector & superblock inspection for **NTFS, FAT32, exFAT, ext4, APFS, and RAW** unformatted partitions.
3. **S.M.A.R.T. Disk Health Monitor & Byte-to-Byte `.IMG` Disk Cloner**
   - Evaluates physical drive temperature, reallocated sectors, pending sectors, and read error rates before scanning.
   - Creates resilient byte-to-byte **`.img` disk clones** + `.img.map` rescue logs + **SHA-256** integrity verification in **Strict Kernel Read-Only Mode** (`GENERIC_READ` / `O_RDONLY`) so physically failing drives are never overwritten.
4. **Live Smart Preview, Hex Inspector & AI/Heuristic Header Repair**
   - Preview photos, audio, video, PDFs, and raw sector hex bytes (`Offset | Hex | ASCII`) before recovery.
   - **1-Click Smart Header Repair:** Reconstructs wiped PNG signatures & recalculates broken chunk `CRC32` checksums, restores damaged JPEG `SOI`/`JFIF`/`EOI` markers, rebuilds broken PDF `%PDF-1.7` headers & `xref` object tables, and fixes truncated `RIFF`/`MP4` payload sizes.
5. **Pause & Resume Scan Sessions + Instant Filtering**
   - Save scan checkpoints (`.nxsession.json`) at any byte/sector offset and resume multi-hour 1TB/2TB scans anytime.
   - Filter thousands of discovered files instantaneously by category, `.ext`, file size, integrity confidence, or keyword.

---

## Download / Build Windows 10 & Windows 11 `.EXE` Installer

Every push or manual run of the GitHub Actions workflow ([`.github/workflows/build-nexus-rescue.yml`](.github/workflows/build-nexus-rescue.yml)) automatically compiles the **C++17 Native Engine (`nexus_engine.exe`)** and packages two ready-to-run Windows 10/11 executables:

| Package | Description |
| :--- | :--- |
| **`NexusRescue-Setup-1.0.0-win-x64.exe`** | Full Windows 10 / 11 NSIS Setup Installer (Desktop & Start Menu shortcuts, custom install path, UAC support, uninstaller) |
| **`NexusRescue-Portable-1.0.0-win-x64.exe`** | Zero-install Portable `.exe` — run directly from an external USB stick so zero bytes are written to an affected `C:` drive |

### How to Get the `.EXE` from GitHub Actions
1. Open the **Actions** tab in this repository (`muaaz-iqbal/mi-softwears`).
2. Select **Build NexusRescue Desktop (.EXE Windows 10/11 & Linux)** (or click **Run workflow**).
3. Download **`NexusRescue-Windows-10-11-x64-EXE`** from the workflow run's **Artifacts** section!
4. Pushing a version tag (e.g. `git tag v1.0.0 && git push origin v1.0.0`) also publishes all `.exe`, `.AppImage`, and `.deb` installers directly to **GitHub Releases**.

---

## Local Development Quick Start

```bash
# Install dependencies & compile the native C++17 engine
npm run setup

# Run the Forensic Engine + React Dark-Mode Dashboard
npm run dev

# Run automated forensic carving, header repair & disk cloning verification
npm run test:engine

# Package Windows 10/11 .exe locally (on Windows)
npm run dist:win
```

---

## License

**MIT License** — 100% Free & Open Public Software by **Muaaz Iqbal (MI Softwares)**.
