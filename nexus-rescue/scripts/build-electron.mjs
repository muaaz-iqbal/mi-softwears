#!/usr/bin/env node
/**
 * Bundles electron/main.ts (+ server/*) and electron/preload.ts into
 * self-contained zero-dependency CommonJS files (dist-electron/main.cjs & preload.cjs)
 * using esbuild, and strictly verifies ZERO external npm modules are required at runtime!
 */
import fs from 'node:fs';
import { builtinModules } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist-electron');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

await build({
  entryPoints: [path.join(rootDir, 'electron', 'main.ts')],
  outfile: path.join(outDir, 'main.cjs'),
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  external: ['electron'],
  sourcemap: false,
  logLevel: 'info',
});

await build({
  entryPoints: [path.join(rootDir, 'electron', 'preload.ts')],
  outfile: path.join(outDir, 'preload.cjs'),
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  external: ['electron'],
  sourcemap: false,
  logLevel: 'info',
});

// Strict Runtime Dependency Audit: Ensure ZERO external node_modules are required!
const allowedBuiltins = new Set([
  'electron',
  ...builtinModules,
  ...builtinModules.map((m) => `node:${m}`),
]);

for (const file of ['main.cjs', 'preload.cjs']) {
  const full = path.join(outDir, file);
  const code = fs.readFileSync(full, 'utf8');
  const reqRegex = /require\(["']([^"']+)["']\)/g;
  let m;
  while ((m = reqRegex.exec(code)) !== null) {
    const modName = m[1];
    if (!allowedBuiltins.has(modName)) {
      throw new Error(
        `[FATAL BUNDLE AUDIT] ${file} contains external require('${modName}')! Only built-in node:* and 'electron' are permitted.`
      );
    }
  }
  console.log(`[NexusRescue Bundle Audit] Verified ${file}: 100% self-contained (zero external node_modules)!`);
}
