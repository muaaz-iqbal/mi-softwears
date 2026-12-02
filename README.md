<div align="center">

<img src="./docs/assets/nexus-rescue-hero.png" alt="NexusRescue — Next-Gen Forensic Data Recovery Suite" width="100%" />

<br />

<img src="./docs/assets/app-icon.png" alt="NexusRescue Icon" width="108" height="108" />

# NexusRescue Pro `v2.0`
### **Industry-Leading Forensic Data Recovery, Raw File Carving, S.M.A.R.T. Disk Health & `.IMG` Cloning Suite**
*Flagship Software #1 of **MI Softwares** — Created & Maintained by **Muaaz Iqbal***

[![Latest Release](https://img.shields.io/github/v/release/muaaz-iqbal/mi-softwears?style=for-the-badge&logo=github&label=Latest%20Release&color=06b6d4)](https://github.com/muaaz-iqbal/mi-softwears/releases/latest)
[![Build & Release CI](https://img.shields.io/github/actions/workflow/status/muaaz-iqbal/mi-softwears/build-nexus-rescue.yml?style=for-the-badge&logo=githubactions&label=Windows%2010%2F11%20%26%20Linux%20Build)](https://github.com/muaaz-iqbal/mi-softwears/actions)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11%20%7C%20Linux%20%7C%20macOS-10b981?style=for-the-badge&logo=windows11&logoColor=white)](https://github.com/muaaz-iqbal/mi-softwears/releases/latest)
[![License](https://img.shields.io/badge/License-100%25%20Free%20Forever%20(MIT)-8b5cf6?style=for-the-badge)](./README.md#license)

<br />

### **One-Click Official Downloads (Windows 10 & Windows 11 — 64-bit)**

| Installer Package | Best For | Direct Download |
| :--- | :--- | :---: |
| **Windows Setup Installer (`.exe`)** | Full installation with **3D Desktop Shortcut**, Start Menu entry, custom directory selector & Uninstaller | [**Download `NexusRescue-Setup-2.0.0-win-x64.exe`**](https://github.com/muaaz-iqbal/mi-softwears/releases/latest/download/NexusRescue-Setup-2.0.0-win-x64.exe) |
| **Windows Portable Edition (`.exe`)** | Zero-install forensic mode — run straight from a USB flash drive so **0 bytes** touch an affected `C:` drive | [**Download `NexusRescue-Portable-2.0.0-win-x64.exe`**](https://github.com/muaaz-iqbal/mi-softwears/releases/latest/download/NexusRescue-Portable-2.0.0-win-x64.exe) |
| **Linux AppImage & Debian (`.deb`)** | Ubuntu, Debian, Fedora, Arch & Linux recovery workstations | [**View All Release Assets**](https://github.com/muaaz-iqbal/mi-softwears/releases/latest) |

</div>

---

## Why NexusRescue Pro?

Most commercial recovery tools let you scan a drive for hours—only to lock your recovered family photos and critical documents behind a **$69–$99 paywall** or a **100 MB–500 MB free cap**.

**NexusRescue Pro** (part of the **MI Softwares** public initiative by **Muaaz Iqbal**) is **100% Free Forever with Unlimited Recovery**:
- **Zero Recovery Size Limits** — Recover 1 KB or 4 TB completely free.
- **Strict Kernel-Level Read-Only Shield** — Source drives open exclusively with Win32 `GENERIC_READ` / POSIX `O_RDONLY` flags so damaged sectors are **never** overwritten.
- **Native C++17 Sector Carving Engine (`nexus_engine`)** — High-throughput sequential 1 MB window scanner with 4 KB hardware alignment for raw volumes (`\\.\D:`, `\\.\PhysicalDrive0`, `/dev/nvme*`, `.img`).
- **Self-Contained Zero-Dependency Desktop Runtime** — Launches instantaneously from your Windows 10/11 Desktop Shortcut with zero external runtime installations required.

---

## Comparison with Commercial Tools

| Capability | **NexusRescue Pro v2.0 (MI Softwares)** | Typical Paid Tools ($69–$99/yr) | Basic Free Utilities |
| :--- | :---: | :---: | :---: |
| **Unlimited Free Data Recovery** | **Yes (100% Free Forever)** | Locked after 100–500 MB | Yes |
| **File Systems (`NTFS`, `FAT32`, `exFAT`, `ext4`, `APFS`, `RAW`)** | **All 6 Supported** | Partial (OS-restricted) | Usually FAT/NTFS only |
| **Raw Magic-Byte File Carving (32+ Signatures)** | **Yes + Secondary Damaged-Header Detection** | Yes | Basic headers only |
| **Smart AI Media & PDF Header Repair** | **Built-in (`PNG`, `JPG`, `PDF`, `WAV`, `MP4`)** | Extra $40+ "Pro Ultra" tier | None |
| **S.M.A.R.T. Disk Health + `.IMG` Safe Cloning** | **Built-in (`SHA-256` + `.map` log)** | Extra add-on | Command-line only |
| **Pause & Resume 1TB/2TB Scan Sessions** | **Automatic `.nxsession` Checkpoints** | Yes | Rarely |
| **Live Preview + Raw Sector Hex Inspector** | **Yes (Inline Photo, Audio, Video, PDF & Hex)** | Preview only | None |

---

## Key Technologies & Features

### 1. Multi-Mode Forensic Scanning
- **Quick Scan (Instant Trash & Directory Recovery):**
  - Parses Windows 10 & Windows 11 `$Recycle.Bin` binary `$I` metadata headers (Version 1 & Version 2 structures) to restore **original UTF-16LE file paths** and **exact deletion timestamps**, paired with `$R` data streams.
  - Recovers Linux FreeDesktop Trash (`~/.local/share/Trash`), macOS `~/.Trash`, and deleted FAT32 `0xE5` directory entries in seconds.
- **Deep Sector-by-Sector Raw File Carving:**
  - Reconstructs lost files from formatted, corrupted, or unallocated `RAW` USB flash drives, SD/MicroSD cards, external HDDs, and NVMe SSDs by analyzing headers, footers, chunk CRCs, RIFF sizes, PKZIP OpenXML structures (`.docx`, `.xlsx`, `.pptx`), and ISO BMFF video atoms (`.mp4`, `.mov`).
  - **Secondary Structural Detection:** Even if the starting magic bytes of a file were overwritten, NexusRescue detects surviving internal structures (`IHDR` chunks, `JFIF`/`Exif` markers, indirect PDF `1 0 obj` blocks) and flags them for **1-Click Smart AI Repair**.

### 2. Broad File System Architecture
Inspects boot sectors, BIOS Parameter Blocks (BPB), and container superblocks across:
- **Windows:** `NTFS`, `FAT32`, `exFAT`
- **Linux & macOS:** `ext4` (`0xEF53` superblock), `APFS` (`NXSB` container superblock)
- **Damaged / Wiped Media:** Unformatted `RAW` partitions & byte-level `.img`, `.dd`, `.iso`, `.vhd` images

### 3. S.M.A.R.T. Disk Health Monitor & Byte-to-Byte `.IMG` Disk Cloner
- Evaluates drive temperature, reallocated bad sectors, spin retries, pending sectors, and overall hardware health score (`0–100%`) **before** stressing physical heads.
- When physical degradation is detected, NexusRescue warns you immediately and creates a **Strict Read-Only Byte-to-Byte `.IMG` Clone** (with 512-byte bad-sector fallback zero-fill, `.img.map` rescue mapfile, and **SHA-256** cryptographic integrity verification).

### 4. Standalone & Inline Smart AI Header Repair Studio
- **PNG Repair:** Restores wiped 8-byte PNG signatures, walks chunks to recalculate broken IEEE 802.3 `CRC32` checksums, and appends missing `IEND` trailers.
- **JPEG Repair:** Reconstructs damaged `SOI` + `JFIF`/`EXIF` markers and appends missing `FF D9` End-Of-Image markers.
- **PDF Cross-Reference (`xref`) Rebuilder:** Restores `%PDF-1.7` headers, scans surviving `N 0 obj` byte offsets, and rebuilds valid `xref` tables + `%%EOF` trailers.
- **RIFF / MP4 Container Repair:** Recalculates truncated payload lengths in `.wav`, `.avi`, `.webp`, and `.mp4` streams.

### 5. Pause & Resume Sessions + Precision Filtering
- Pause huge 1TB / 2TB deep scans at any instant—checkpoints save automatically to `.nxsession.json` and resume from the **exact LBA sector offset** even after restarting your PC.
- Filter thousands of files instantaneously by category (`Photos`, `Videos`, `Audio`, `Documents`, `Archives`, `Databases`, `Needs Repair`), extension (`.mp4`, `.jpg`, `.pdf`, `.docx`), file size, or raw hex signature.

---

## System Architecture

```text
mi-softwears/
├── .github/workflows/
│   └── build-nexus-rescue.yml       # Automated Windows 10/11 (.exe), Linux & GitHub Releases CI/CD
├── docs/assets/                     # Hero banner & high-DPI 3D application branding
└── nexus-rescue/                    # NexusRescue Pro v2.0 Desktop Application
    ├── engine/
    │   ├── nexus_engine.cpp         # Native C++17 Win32/POSIX Read-Only Sector Carver & Disk Cloner
    │   └── build-engine.mjs         # Static C++17 compiler pipeline (MSVC / MinGW-w64 / GCC / Clang)
    ├── server/
    │   ├── index.ts                 # Zero-dependency Node HTTP + SSE forensic telemetry server
    │   ├── recoveryService.ts       # Session checkpoints, $Recycle.Bin parser, S.M.A.R.T. & cloning
    │   ├── mediaRepair.ts           # Binary PNG/JPG/PDF/RIFF/MP4 header & CRC/xref repair engine
    │   ├── zipBuilder.ts            # Pure Node zlib PKZIP generator (zero external runtime deps)
    │   └── forensicLab.ts           # Built-in FAT32 & NTFS binary sandbox image generator
    ├── electron/
    │   ├── main.ts                  # Native Windows 10/11 frameless shell, UAC Admin helper & IPC
    │   └── preload.ts               # Context-isolated desktop bridge
    └── src/                         # Modern Dark-Mode UI (React 18 + TypeScript + Tailwind CSS)
```

---

## Windows 10 & Windows 11 Installation Guide

1. Download [**`NexusRescue-Setup-2.0.0-win-x64.exe`**](https://github.com/muaaz-iqbal/mi-softwears/releases/latest/download/NexusRescue-Setup-2.0.0-win-x64.exe) from the [**Official Releases**](https://github.com/muaaz-iqbal/mi-softwears/releases/latest) page.
2. *(Note: Since this is a free open-source public build without a paid corporate EV certificate, if Windows SmartScreen appears, click **More info** -> **Run anyway**.)*
3. Follow the **NexusRescue Setup Wizard**—it automatically creates your **Desktop Shortcut** and **Start Menu** icon and launches NexusRescue!
4. **Tip for Physical Raw Sector Recovery:** To carve raw unallocated sectors directly from `C:`, `D:`, or formatted USB drives on Windows, click **"Unlock Raw Disk Admin Mode"** inside the app (or right-click the NexusRescue Desktop Shortcut -> **Run as administrator**).
5. **Forensic Safety Best Practice:** Never save recovered files onto the same drive you are recovering from—choose a second partition, external USB, or download bundle!

---

## Build From Source (Developers)

```bash
# 1. Clone repository
git clone https://github.com/muaaz-iqbal/mi-softwears.git
cd mi-softwears

# 2. Install dependencies & compile native C++17 engine
npm run setup

# 3. Launch live development environment
npm run dev

# 4. Run automated forensic carving, header repair & zero-dep bundle tests
npm run test:engine

# 5. Package Windows 10/11 Setup (.exe) & Portable (.exe)
npm run dist:win
```

---

## MI Softwares Public Roadmap
**MI Softwares** by **Muaaz Iqbal** is building a complete ecosystem of free, high-craft utilities for the public:
- [x] **#1: NexusRescue Pro v2.0** — Forensic Data Recovery, Raw File Carving, S.M.A.R.T. Health & Disk Cloning Suite
- [ ] *Upcoming MI Softwares public desktop tools coming soon in this repository!*

---

## License & Credits

Released under the **MIT License** — 100% Free Forever for personal, educational, and commercial use.  
Designed & Engineered for **MI Softwares** by **Muaaz Iqbal** ([`@muaaz-iqbal`](https://github.com/muaaz-iqbal)).
