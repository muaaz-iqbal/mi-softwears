/**
 * End-to-End Automated Verification Suite for NexusRescue Engine
 * Runs locally & in GitHub Actions (Windows 10/11 + Linux) before packaging .exe
 */
import assert from 'node:assert';
import fs from 'node:fs';
import { RecoveryService } from '../server/recoveryService';

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log('=== NexusRescue Forensic Engine Self-Test ===');
  const svc = new RecoveryService();

  const engineInfo = svc.getEngineInfo();
  console.log('1. Engine Info:', JSON.stringify(engineInfo));
  assert.strictEqual(engineInfo.readOnlyKernelLock, true, 'Strict Read-Only Lock must be active');

  const drives = svc.listDrives();
  console.log(`2. Enumerated ${drives.length} drives:`, drives.map((d) => `${d.name} [${d.fsType}]`));
  assert(drives.length >= 3, 'Should detect Forensic USB, Degraded HDD, and Recycle Bin');

  // Test Quick Scan on Recycle Bin ($I/$R Windows 10/11 parser)
  const trashSession = svc.startScan('system-recycle-bin', 'quick');
  while (svc.getSession(trashSession.id)?.status === 'scanning') {
    await sleep(100);
  }
  const finishedTrash = svc.getSession(trashSession.id)!;
  console.log(`3. Recycle Bin Quick Scan found ${finishedTrash.files.length} items`);
  assert(finishedTrash.files.length >= 3, 'Should parse Windows $I/$R Recycle Bin items');

  // Test Deep Raw Carving Scan + Pause & Resume on Formatted FAT32 USB
  const deepSession = svc.startScan('lab-usb-fat32', 'deep');
  await sleep(600);
  const paused = svc.pauseScan(deepSession.id);
  console.log(`4. Paused Deep Scan at byte offset ${paused.scannedBytes} / ${paused.totalBytes}`);
  assert.strictEqual(paused.status, 'paused', 'Session should enter paused state');

  svc.resumeScan(deepSession.id);
  while (svc.getSession(deepSession.id)?.status === 'scanning') {
    await sleep(150);
  }
  const completed = svc.getSession(deepSession.id)!;
  console.log(
    `5. Completed Resumed Deep Scan — Discovered ${completed.files.length} files:`,
    completed.files.map((f) => `${f.name} (${f.ext}, ${f.source}, ${f.integrity})`)
  );
  assert(completed.files.length >= 8, 'Should carve FAT32 deleted entry + intact & corrupted raw files');
  assert(completed.files.some((f) => f.ext === 'docx'), 'Should classify OpenXML PKZIP as .docx');
  assert(completed.files.some((f) => f.source === 'deleted_entry'), 'Should recover FAT32 0xE5 deleted entry');

  // Test AI / Heuristic Binary Header Repair on Corrupted PNG & PDF
  const brokenPng = completed.files.find((f) => f.ext === 'png' && f.repairable);
  assert(brokenPng, 'Should detect header-corrupted PNG via secondary IHDR structural signature');
  const pngRepair = svc.repairCorruptedFile(completed.id, brokenPng.id);
  console.log('6. Repaired Corrupted PNG:', pngRepair.actions);
  assert(pngRepair.afterHeaderHex.startsWith('89504E470D0A1A0A'), 'PNG magic signature must be restored');

  const brokenPdf = completed.files.find((f) => f.ext === 'pdf' && f.repairable);
  assert(brokenPdf, 'Should detect header/xref-corrupted PDF');
  const pdfRepair = svc.repairCorruptedFile(completed.id, brokenPdf.id);
  console.log('7. Repaired Corrupted PDF:', pdfRepair.actions);

  // Test Byte-to-Byte Disk Cloning (.img + .map + SHA-256)
  const cloneJob = await svc.startDiskClone('lab-hdd-ntfs-smart', 'Verified_Safe_Clone');
  for (let i = 0; i < 150 && cloneJob.status === 'cloning'; i++) {
    await sleep(100);
  }
  console.log(`8. Disk Clone Status: ${cloneJob.status}, SHA-256: ${cloneJob.sha256}`);
  assert.strictEqual(cloneJob.status, 'completed', 'Disk clone should complete cleanly');
  assert(cloneJob.sha256 && cloneJob.sha256.length === 64, 'SHA-256 hash should be generated');
  assert(fs.existsSync(cloneJob.destinationPath), 'Cloned .img file must exist on disk');

  // Test Safe Recovery Export with SHA-256 Manifest
  const rec = svc.recoverToDirectory(
    completed.id,
    completed.files.slice(0, 4).map((f) => f.id)
  );
  console.log(`9. Exported ${rec.recoveredCount} files to ${rec.destinationDir}`);
  assert.strictEqual(rec.recoveredCount, 4);

  // Test Pure-Node ZIP Builder (Zero archiver / archiver-utils dependency!)
  const { createZipBuffer } = await import('../server/zipBuilder');
  const zipBuf = createZipBuffer([
    { name: 'test.txt', data: Buffer.from('NexusRescue Pro v2.0 Verified ZIP') },
  ]);
  assert.strictEqual(zipBuf.readUInt32LE(0), 0x04034b50, 'Valid PKZIP magic header 50 4B 03 04');
  console.log(`10. Verified Pure-Node ZIP Builder (${zipBuf.length} bytes, 0 external deps)`);

  console.log('=== ALL NEXUSRESCUE FORENSIC ENGINE TESTS PASSED 100% ===');
}

main().catch((err) => {
  console.error('Engine verification failed:', err);
  process.exit(1);
});
