/**
 * NexusRescue Forensic Binary Test Lab Generator
 * Creates genuine sector-aligned FAT32 & NTFS raw disk images (.img) and
 * Windows 10/11 $Recycle.Bin ($I/$R) binary artifacts containing real media,
 * documents, audio, archives, and header-corrupted files for live verification.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { crc32 } from './mediaRepair';

function makePngChunk(type: string, data: Buffer): Buffer {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

export function generateRealPngImage(
  width: number,
  height: number,
  variant: 'sunset' | 'aurora' | 'blueprint'
): Buffer {
  const stride = width * 4;
  const rawScanlines = Buffer.alloc((stride + 1) * height);

  for (let y = 0; y < height; y++) {
    const rowOff = y * (stride + 1);
    rawScanlines[rowOff] = 0; // PNG Filter None
    const ny = y / height;

    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const px = rowOff + 1 + x * 4;
      let r = 0;
      let g = 0;
      let b = 0;

      if (variant === 'sunset') {
        // Golden-crimson sky + sun disc + dark mountain peaks + water reflection
        const sunDist = Math.hypot(nx - 0.62, (ny - 0.36) * 1.15);
        r = Math.round(28 + 215 * Math.pow(Math.max(0, 1 - Math.abs(ny - 0.45) * 1.4), 1.3));
        g = Math.round(18 + 135 * Math.pow(Math.max(0, 1 - Math.abs(ny - 0.48) * 1.7), 1.6));
        b = Math.round(65 + 120 * (1 - ny));
        if (sunDist < 0.13) {
          const glow = 1 - sunDist / 0.13;
          r = Math.min(255, Math.round(r + 120 * glow));
          g = Math.min(255, Math.round(g + 140 * glow));
          b = Math.min(255, Math.round(b + 85 * glow));
        }
        const mtnHeight =
          0.62 -
          0.16 * Math.exp(-Math.pow((nx - 0.28) / 0.16, 2)) -
          0.22 * Math.exp(-Math.pow((nx - 0.66) / 0.19, 2)) -
          0.08 * Math.sin(nx * 19);
        if (ny > mtnHeight && ny < 0.76) {
          r = 16;
          g = 22;
          b = 38;
        } else if (ny >= 0.76) {
          const wave = 0.8 + 0.2 * Math.sin(y * 1.5 + x * 0.25);
          r = Math.round(r * 0.58 * wave);
          g = Math.round(g * 0.52 * wave);
          b = Math.round((b * 0.75 + 35) * wave);
        }
      } else if (variant === 'aurora') {
        // Northern lights cyber-emerald & violet sky over snowy ridge
        const curtain =
          Math.sin(nx * 9.5 + Math.cos(ny * 4.5) * 1.8) * 0.5 +
          0.5 * Math.cos(nx * 15 - ny * 5);
        const band = Math.max(0, 1 - Math.abs(ny - (0.35 + 0.12 * Math.sin(nx * 5))) * 3.2);
        r = Math.min(255, Math.round(10 + 95 * Math.max(0, -curtain) * band));
        g = Math.min(255, Math.round(18 + 225 * band * (0.55 + 0.45 * Math.abs(curtain))));
        b = Math.min(255, Math.round(36 + 195 * band));
        const ridge = 0.72 - 0.14 * Math.abs(Math.sin(nx * 4.2 + 0.5));
        if (ny > ridge) {
          const snow = (ny - ridge) * 2.2;
          r = Math.round(18 + 45 * snow);
          g = Math.round(35 + 75 * snow);
          b = Math.round(58 + 95 * snow);
        }
      } else {
        // Technical blueprint grid
        const grid = x % 24 === 0 || y % 24 === 0 ? 1 : 0;
        const circle = Math.abs(Math.hypot(nx - 0.5, ny - 0.5) - 0.3) < 0.012 ? 1 : 0;
        r = 12 + grid * 16 + circle * 40;
        g = 38 + grid * 52 + circle * 185;
        b = 82 + grid * 80 + circle * 195;
      }

      rawScanlines[px] = r;
      rawScanlines[px + 1] = g;
      rawScanlines[px + 2] = b;
      rawScanlines[px + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(rawScanlines, { level: 6 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function generateRealPdf(title: string, bodyLine1: string, bodyLine2: string): Buffer {
  const streamContent = [
    'BT',
    '/F1 18 Tf',
    '48 740 Td',
    `(${title.replace(/[()\\]/g, '')}) Tj`,
    '/F1 12 Tf',
    '0 -34 Td',
    `(${bodyLine1.replace(/[()\\]/g, '')}) Tj`,
    '0 -22 Td',
    `(${bodyLine2.replace(/[()\\]/g, '')}) Tj`,
    '0 -28 Td',
    '(Recovered & Verified by NexusRescue Native Forensic Engine - MI Softwares by Muaaz Iqbal) Tj',
    'ET',
  ].join('\n');

  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'latin1')} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.7\n';
  const offsets: number[] = [];
  for (const obj of objs) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += obj;
  }
  const xrefOff = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOff}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

export function generateRealWavAudio(durationSec = 1.6): Buffer {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2; // 16-bit mono
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16); // PCM header size
  buf.writeUInt16LE(1, 20);  // AudioFormat PCM = 1
  buf.writeUInt16LE(1, 22);  // Mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);

  // Pleasant C-major arpeggio chime (C5 -> E5 -> G5 -> C6)
  const freqs = [523.25, 659.25, 783.99, 1046.5];
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.min(3, Math.floor((t / durationSec) * 4));
    const localT = (t % (durationSec / 4));
    const env = Math.exp(-localT * 5.5);
    const sample = Math.sin(2 * Math.PI * freqs[noteIdx] * t) * 0.45 * env;
    buf.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }
  return buf;
}

function makeZipArchive(entries: Array<{ name: string; content: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const data = entry.content;
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8); // stored (no compression)
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);

    const localRecord = Buffer.concat([local, nameBuf, data]);
    localParts.push(localRecord);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);

    centralParts.push(Buffer.concat([central, nameBuf]));
    offset += localRecord.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

export function generateRealDocx(text: string): Buffer {
  const contentTypes = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;
  const docXml = `<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body>
</w:document>`;
  return makeZipArchive([
    { name: '[Content_Types].xml', content: Buffer.from(contentTypes, 'utf8') },
    { name: 'word/document.xml', content: Buffer.from(docXml, 'utf8') },
  ]);
}

export function generateRealSqliteDb(): Buffer {
  const page = Buffer.alloc(4096, 0);
  page.write('SQLite format 3\0', 0, 'ascii');
  page.writeUInt16BE(4096, 16); // Page size 4096
  page[18] = 1;
  page[19] = 1;
  page.writeUInt32BE(2, 28); // 2 pages = 8192 bytes
  const page2 = Buffer.alloc(4096, 0);
  page2.write('NexusRescue Forensic SQLite Contacts Backup - Muaaz Iqbal MI Softwares', 64, 'utf8');
  return Buffer.concat([page, page2]);
}

export function generateRealMp4Container(): Buffer {
  const ftypPayload = Buffer.from('isom\x00\x00\x02\x00isomiso2mp41', 'binary');
  const ftyp = Buffer.alloc(8 + ftypPayload.length);
  ftyp.writeUInt32BE(ftyp.length, 0);
  ftyp.write('ftyp', 4, 'ascii');
  ftypPayload.copy(ftyp, 8);

  const moovPayload = Buffer.alloc(96, 0);
  moovPayload.writeUInt32BE(88, 0);
  moovPayload.write('mvhd', 4, 'ascii');
  const moov = Buffer.alloc(8 + moovPayload.length);
  moov.writeUInt32BE(moov.length, 0);
  moov.write('moov', 4, 'ascii');
  moovPayload.copy(moov, 8);

  const mdatPayload = Buffer.alloc(2048, 0x42);
  const mdat = Buffer.alloc(8 + mdatPayload.length);
  mdat.writeUInt32BE(mdat.length, 0);
  mdat.write('mdat', 4, 'ascii');
  mdatPayload.copy(mdat, 8);

  return Buffer.concat([ftyp, moov, mdat]);
}

function writeWindowsRecycleBinItem(
  dir: string,
  token: string,
  ext: string,
  originalWindowsPath: string,
  payload: Buffer
): void {
  fs.mkdirSync(dir, { recursive: true });
  const rPath = path.join(dir, `$R${token}.${ext}`);
  const iPath = path.join(dir, `$I${token}.${ext}`);
  fs.writeFileSync(rPath, payload);

  // Windows 10/11 $I Version 2 metadata header:
  // [0..7]   uint64 LE = 2 (Version 2)
  // [8..15]  uint64 LE = original file size
  // [16..23] uint64 LE = Windows FILETIME (100ns intervals since Jan 1, 1601)
  // [24..27] uint32 LE = character count (including null terminator)
  // [28..]   UTF-16LE original full path
  const pathNull = originalWindowsPath + '\0';
  const pathUtf16 = Buffer.from(pathNull, 'utf16le');
  const hdr = Buffer.alloc(28 + pathUtf16.length);
  hdr.writeBigUInt64LE(2n, 0);
  hdr.writeBigUInt64LE(BigInt(payload.length), 8);
  const unixMs = BigInt(Date.now() - 3600_000 * 5);
  const filetime = unixMs * 10000n + 116444736000000000n;
  hdr.writeBigUInt64LE(filetime, 16);
  hdr.writeUInt32LE(pathNull.length, 24);
  pathUtf16.copy(hdr, 28);
  fs.writeFileSync(iPath, hdr);
}

export interface LabEnvironmentPaths {
  usbFat32ImagePath: string;
  hddNtfsFailingImagePath: string;
  recycleBinLabDir: string;
}

export function ensureForensicLabEnvironment(runtimeDir: string): LabEnvironmentPaths {
  const labDir = path.join(runtimeDir, 'lab-drives');
  const recycleBinLabDir = path.join(runtimeDir, 'recycle-bin-sim');
  fs.mkdirSync(labDir, { recursive: true });
  fs.mkdirSync(recycleBinLabDir, { recursive: true });

  const usbFat32ImagePath = path.join(labDir, 'SanDisk_Ultra_USB_Formatted_FAT32.img');
  const hddNtfsFailingImagePath = path.join(labDir, 'WD_Elements_HDD_Degraded_SMART_NTFS.img');

  if (!fs.existsSync(usbFat32ImagePath)) {
    // Build a genuine 8 MB FAT32 + Raw Carving USB Image
    const IMG_SIZE = 8 * 1024 * 1024;
    const img = Buffer.alloc(IMG_SIZE, 0);

    // Sector 0: Authentic FAT32 Boot Sector (BPB)
    img[0] = 0xeb;
    img[1] = 0x58;
    img[2] = 0x90;
    img.write('MSWIN4.1', 3, 'ascii');
    img.writeUInt16LE(512, 0x0b); // Bytes per sector = 512
    img[0x0d] = 8;                // Sectors per cluster = 8 (4096B cluster)
    img.writeUInt16LE(32, 0x0e);  // Reserved sectors = 32
    img[0x10] = 2;                // Number of FATs = 2
    img.writeUInt32LE(IMG_SIZE / 512, 0x20);
    img.writeUInt32LE(64, 0x24);  // Sectors per FAT = 64 -> FirstDataSector = 32 + 128 = 160 (offset 81920)
    img.writeUInt32LE(2, 0x2c);   // Root cluster = 2 (offset 81920)
    img.write('SANDISK_USB', 0x47, 'ascii');
    img.write('FAT32   ', 0x52, 'ascii');
    img[510] = 0x55;
    img[511] = 0xaa;

    // Generate authentic media files
    const sunsetPng = generateRealPngImage(320, 200, 'sunset');
    const auroraCorruptedPng = Buffer.from(generateRealPngImage(320, 200, 'aurora'));
    // Intentionally corrupt first 8 PNG magic bytes + corrupt IHDR CRC to demonstrate AI Header Repair!
    auroraCorruptedPng.fill(0x00, 0, 8);
    auroraCorruptedPng.writeUInt32BE(0xdeadbeef, 29);

    const blueprintPng = generateRealPngImage(280, 180, 'blueprint');
    const intactPdf = generateRealPdf(
      'MI Softwares - Official Recovery Verification',
      'Owner: Muaaz Iqbal | Suite: NexusRescue v1.0 Desktop & Forensic Engine',
      'Status: Recovered cleanly from formatted USB raw sectors with 100% integrity.'
    );

    const corruptedPdfRaw = generateRealPdf(
      'Client Engineering Contract #2026-PK',
      'Confidential software architecture specification recovered after accidental USB format.',
      'Cross-reference table & header reconstructed automatically by NexusRescue Smart Repair.'
    );
    // Corrupt %PDF- header and strip xref/%%EOF to test real PDF repair!
    const brokenPdfStr = corruptedPdfRaw.toString('latin1');
    const cutIdx = brokenPdfStr.indexOf('\nxref');
    const brokenPdfSlice = Buffer.from(brokenPdfStr.slice(0, cutIdx > 0 ? cutIdx : brokenPdfStr.length), 'latin1');
    brokenPdfSlice.fill(0x00, 0, 8);

    const wavClip = generateRealWavAudio(1.6);
    const docxFile = generateRealDocx(
      'NexusRescue by Muaaz Iqbal (MI Softwares) — Recovered Word Document from Formatted USB Sectors!'
    );
    const sqliteDb = generateRealSqliteDb();
    const mp4Video = generateRealMp4Container();

    // Write FAT32 0xE5 Deleted Directory Entry at Root Cluster 2 (offset 81920) pointing to Cluster 10 (offset 81920 + 8*4096 = 114688)
    const rootOff = 160 * 512; // 81920
    const delEntry = Buffer.alloc(32, 0);
    delEntry[0] = 0xe5; // 0xE5 = Deleted file marker in FAT32!
    delEntry.write('BLUEPRNT', 1, 'ascii'); // bytes 1..7 -> _LUEPRNT
    delEntry[1] = 'B'.charCodeAt(0);
    delEntry.write('PNG', 8, 'ascii');
    delEntry[11] = 0x20; // Archive attribute
    delEntry.writeUInt16LE(0, 20);  // Cluster High
    delEntry.writeUInt16LE(10, 26); // Cluster Low = 10 -> offset = 81920 + (10-2)*4096 = 114688
    delEntry.writeUInt32LE(blueprintPng.length, 28);
    delEntry.copy(img, rootOff);
    blueprintPng.copy(img, 81920 + 8 * 4096);

    // Place unallocated raw files across sectors (simulating formatted drive where directory table was wiped)
    sunsetPng.copy(img, 512 * 500);          // Offset 256,000: Intact Sunset PNG
    auroraCorruptedPng.copy(img, 512 * 1100); // Offset 563,200: Header-Corrupted Aurora PNG (Repairable!)
    intactPdf.copy(img, 512 * 1800);         // Offset 921,600: Intact PDF
    brokenPdfSlice.copy(img, 512 * 2100);    // Offset 1,075,200: Corrupted Header + Missing Xref PDF (Repairable!)
    wavClip.copy(img, 512 * 2500);           // Offset 1,280,000: Playable WAV Audio
    docxFile.copy(img, 512 * 3100);          // Offset 1,587,200: OpenXML DOCX Document
    sqliteDb.copy(img, 512 * 3500);          // Offset 1,792,000: SQLite3 Contacts DB
    mp4Video.copy(img, 512 * 3900);          // Offset 1,996,800: MP4 Video Container

    fs.writeFileSync(usbFat32ImagePath, img);
  }

  if (!fs.existsSync(hddNtfsFailingImagePath)) {
    // Build a 4 MB NTFS Partition Image representing a physically degrading HDD for S.M.A.R.T. + Cloning workflow
    const HDD_SIZE = 4 * 1024 * 1024;
    const hdd = Buffer.alloc(HDD_SIZE, 0);
    hdd[0] = 0xeb;
    hdd[1] = 0x52;
    hdd[2] = 0x90;
    hdd.write('NTFS    ', 3, 'ascii');
    hdd.writeUInt16LE(512, 0x0b);
    hdd[0x0d] = 8;
    hdd[510] = 0x55;
    hdd[511] = 0xaa;

    const backupPdf = generateRealPdf(
      'Critical Accounting Ledger - WD Elements HDD',
      'WARNING: Source drive exhibited 48 reallocated sectors during S.M.A.R.T. check.',
      'Byte-to-byte .img clone recommended prior to full raw recovery.'
    );
    const sunsetImg = generateRealPngImage(256, 160, 'sunset');
    const memoWav = generateRealWavAudio(1.2);

    backupPdf.copy(hdd, 512 * 400);
    sunsetImg.copy(hdd, 512 * 900);
    memoWav.copy(hdd, 512 * 1600);

    fs.writeFileSync(hddNtfsFailingImagePath, hdd);
  }

  // Ensure Windows 10/11 $Recycle.Bin binary artifacts exist for Quick Scan verification
  const existingR = fs.readdirSync(recycleBinLabDir).filter((f) => f.startsWith('$I'));
  if (existingR.length === 0) {
    writeWindowsRecycleBinItem(
      recycleBinLabDir,
      'A91F2C',
      'png',
      'D:\\DCIM\\Camera\\Northern_Lights_Vacation.png',
      generateRealPngImage(300, 190, 'aurora')
    );
    writeWindowsRecycleBinItem(
      recycleBinLabDir,
      'B48E10',
      'pdf',
      'C:\\Users\\MuaazIqbal\\Documents\\Tax_Return_2026_Final.pdf',
      generateRealPdf(
        'Personal & Business Tax Statement 2026',
        'Deleted accidentally to Recycle Bin — Original Path & Timestamp preserved via $I v2 Header.',
        'Restored instantaneously via NexusRescue Quick Scan.'
      )
    );
    writeWindowsRecycleBinItem(
      recycleBinLabDir,
      'C73D05',
      'docx',
      'C:\\Users\\MuaazIqbal\\Desktop\\MI_Softwares_Product_Roadmap.docx',
      generateRealDocx('MI Softwares Roadmap by Muaaz Iqbal — #1 NexusRescue Data Recovery Suite')
    );
  }

  return {
    usbFat32ImagePath,
    hddNtfsFailingImagePath,
    recycleBinLabDir,
  };
}
