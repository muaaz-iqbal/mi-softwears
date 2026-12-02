#!/usr/bin/env node
/**
 * Cross-Platform Native Engine Builder for NexusRescue
 * Compiles engine/nexus_engine.cpp into resources/bin/nexus_engine[.exe]
 * Supports:
 *   - Windows (MinGW-w64 g++ static OR MSVC cl.exe static /MT)
 *   - Linux (g++ / clang++ -O3)
 *   - macOS (clang++ -O3)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcFile = path.join(__dirname, 'nexus_engine.cpp');
const outDir = path.join(rootDir, 'resources', 'bin');
fs.mkdirSync(outDir, { recursive: true });

const isWin = process.platform === 'win32';
const outBin = path.join(outDir, isWin ? 'nexus_engine.exe' : 'nexus_engine');

function tryCompile(cmd, args, label) {
  try {
    console.log(`[NexusRescue Engine] Compiling with ${label}...`);
    execFileSync(cmd, args, { stdio: 'inherit', cwd: rootDir });
    if (fs.existsSync(outBin)) {
      if (!isWin) fs.chmodSync(outBin, 0o755);
      const stat = fs.statSync(outBin);
      console.log(`[NexusRescue Engine] Built ${outBin} (${(stat.size / 1024).toFixed(1)} KB)`);
      return true;
    }
  } catch (err) {
    console.warn(`[NexusRescue Engine] ${label} not used: ${err.message}`);
  }
  return false;
}

let ok = false;
if (isWin) {
  ok =
    tryCompile(
      'g++',
      ['-std=c++17', '-O3', '-static', '-static-libgcc', '-static-libstdc++', srcFile, '-o', outBin],
      'MinGW-w64 g++ (Static Win64)'
    ) ||
    tryCompile(
      'cl',
      ['/nologo', '/std:c++17', '/O2', '/EHsc', '/MT', srcFile, `/Fe:${outBin}`],
      'MSVC cl.exe (Static /MT Win64)'
    );
} else {
  ok =
    tryCompile('g++', ['-std=c++17', '-O3', srcFile, '-o', outBin], 'GNU g++ C++17') ||
    tryCompile('clang++', ['-std=c++17', '-O3', srcFile, '-o', outBin], 'LLVM clang++ C++17');
}

if (!ok) {
  console.warn('[NexusRescue Engine] Native C++ compiler unavailable; Node.js native Buffer engine fallback will be used.');
} else {
  // Smoke-test the compiled binary
  const ver = execFileSync(outBin, ['version'], { encoding: 'utf8' }).trim();
  console.log(`[NexusRescue Engine] Verified native binary: ${ver}`);
}
