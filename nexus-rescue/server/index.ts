/**
 * NexusRescue Zero-Dependency Forensic HTTP + SSE Engine Server
 * Built purely on Node.js core modules (node:http, node:fs, node:path, node:zlib)
 * so packaged Electron (.exe / app.asar) NEVER fails on external npm transitive dependencies!
 */
import fs from 'node:fs';
import http, { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { RecoveryService } from './recoveryService';
import { CloneJob, ScanMode, ScanSession } from './types';
import { createZipBuffer, ZipEntryInput } from './zipBuilder';

const MIME_BY_EXT: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(body.length),
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readRawBody(req: IncomingMessage, maxBytes = 64 * 1024 * 1024): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload exceeds maximum allowed size'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody<T = Record<string, unknown>>(req: IncomingMessage): Promise<T> {
  const buf = await readRawBody(req, 10 * 1024 * 1024);
  if (buf.length === 0) return {} as T;
  return JSON.parse(buf.toString('utf8')) as T;
}

export function createNexusHttpServer(options?: {
  service?: RecoveryService;
  staticDistDir?: string;
}): { server: http.Server; service: RecoveryService } {
  const service = options?.service || new RecoveryService();
  const staticDistDir = options?.staticDistDir;

  const server = http.createServer(async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const method = (req.method || 'GET').toUpperCase();
      const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = parsedUrl.pathname;

      // CORS Preflight
      if (method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, X-File-Name',
        });
        res.end();
        return;
      }

      // 1. System Health & Engine Info
      if (method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          ok: true,
          app: 'NexusRescue',
          version: '2.0.0',
          publisher: 'MI Softwares — Muaaz Iqbal',
          license: '100% Free Forever (Unlimited Recovery)',
          engine: service.getEngineInfo(),
        });
        return;
      }

      // 2. Settings
      if (method === 'GET' && pathname === '/api/settings') {
        sendJson(res, 200, service.getSettings());
        return;
      }
      if (method === 'PUT' && pathname === '/api/settings') {
        const body = await readJsonBody(req);
        sendJson(res, 200, service.updateSettings(body));
        return;
      }

      // 3. Drives & Disk Images
      if (method === 'GET' && pathname === '/api/drives') {
        sendJson(res, 200, service.listDrives());
        return;
      }

      if (method === 'POST' && pathname === '/api/drives/attach-path') {
        const body = await readJsonBody<{ filePath?: string; name?: string }>(req);
        if (!body.filePath) {
          sendJson(res, 400, { error: 'filePath is required' });
          return;
        }
        const drive = service.attachDiskImage(String(body.filePath), body.name ? String(body.name) : undefined);
        sendJson(res, 200, drive);
        return;
      }

      if (method === 'POST' && pathname === '/api/drives/upload-raw') {
        const origName = parsedUrl.searchParams.get('filename') || 'Uploaded_Disk.img';
        const safeName = origName.replace(/[^a-zA-Z0-9._-]+/g, '_');
        const finalPath = path.join(service.uploadsDir, `${Date.now()}_${safeName}`);
        await new Promise<void>((resolve, reject) => {
          const ws = fs.createWriteStream(finalPath);
          req.pipe(ws);
          ws.on('finish', () => resolve());
          ws.on('error', reject);
          req.on('error', reject);
        });
        const drive = service.attachDiskImage(finalPath, `Attached: ${origName}`);
        sendJson(res, 200, drive);
        return;
      }

      if (method === 'POST' && pathname === '/api/lab/reset') {
        sendJson(res, 200, service.rebuildForensicLab());
        return;
      }

      // 4. Real-Time SSE Stream
      if (method === 'GET' && pathname === '/api/events') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
          'Access-Control-Allow-Origin': '*',
        });

        const onSession = (session: ScanSession) => {
          res.write(`event: session_update\ndata: ${JSON.stringify(session)}\n\n`);
        };
        const onClone = (job: CloneJob) => {
          res.write(`event: clone_update\ndata: ${JSON.stringify(job)}\n\n`);
        };

        service.on('session_update', onSession);
        service.on('clone_update', onClone);

        const heartbeat = setInterval(() => {
          res.write(': ping\n\n');
        }, 15000);

        req.on('close', () => {
          clearInterval(heartbeat);
          service.off('session_update', onSession);
          service.off('clone_update', onClone);
        });
        return;
      }

      // 5. Sessions & Scans
      if (method === 'GET' && pathname === '/api/sessions') {
        sendJson(res, 200, service.listSessions());
        return;
      }

      if (method === 'POST' && pathname === '/api/scans/start') {
        const body = await readJsonBody<{ driveId?: string; mode?: string }>(req);
        const scanMode: ScanMode = body.mode === 'quick' ? 'quick' : 'deep';
        const session = service.startScan(String(body.driveId || ''), scanMode);
        sendJson(res, 200, session);
        return;
      }

      const scanActionMatch = pathname.match(/^\/api\/scans\/([^/]+)\/(pause|resume|cancel)$/);
      if (method === 'POST' && scanActionMatch) {
        const sid = decodeURIComponent(scanActionMatch[1]);
        const action = scanActionMatch[2];
        if (action === 'pause') {
          sendJson(res, 200, service.pauseScan(sid));
        } else if (action === 'resume') {
          sendJson(res, 200, service.resumeScan(sid));
        } else {
          sendJson(res, 200, service.cancelScan(sid) || { ok: true });
        }
        return;
      }

      const sessionMatch = pathname.match(/^\/api\/sessions\/([^/]+)$/);
      if (sessionMatch) {
        const sid = decodeURIComponent(sessionMatch[1]);
        if (method === 'GET') {
          const s = service.getSession(sid);
          if (!s) {
            sendJson(res, 404, { error: 'Session not found' });
            return;
          }
          sendJson(res, 200, s);
          return;
        }
        if (method === 'DELETE') {
          service.deleteSession(sid);
          sendJson(res, 200, { ok: true });
          return;
        }
      }

      // 6. Live File Preview, Hex Inspector & Header Repair
      const fileActionMatch = pathname.match(/^\/api\/sessions\/([^/]+)\/files\/([^/]+)\/(preview|hex|repair)$/);
      if (fileActionMatch) {
        const sid = decodeURIComponent(fileActionMatch[1]);
        const fid = decodeURIComponent(fileActionMatch[2]);
        const sub = fileActionMatch[3];

        if (method === 'GET' && sub === 'preview') {
          const { file, buffer } = service.extractFileBuffer(sid, fid);
          const isDownload = parsedUrl.searchParams.get('download') === '1';
          const disp = `${isDownload ? 'attachment' : 'inline'}; filename="${file.name.replace(/"/g, '')}"`;
          res.writeHead(200, {
            'Content-Type': file.mime || 'application/octet-stream',
            'Content-Length': String(buffer.length),
            'Content-Disposition': disp,
            'Cache-Control': 'no-store',
            'Access-Control-Allow-Origin': '*',
          });
          res.end(buffer);
          return;
        }

        if (method === 'GET' && sub === 'hex') {
          sendJson(res, 200, service.inspectFileHex(sid, fid));
          return;
        }

        if (method === 'POST' && sub === 'repair') {
          sendJson(res, 200, service.repairCorruptedFile(sid, fid));
          return;
        }
      }

      // 7. Standalone File Header Repair Studio (Repair any file directly from PC!)
      if (method === 'POST' && pathname === '/api/repair-standalone') {
        const fname = parsedUrl.searchParams.get('filename') || 'corrupted_media.png';
        const raw = await readRawBody(req, 64 * 1024 * 1024);
        if (raw.length === 0) {
          sendJson(res, 400, { error: 'Empty file uploaded' });
          return;
        }
        sendJson(res, 200, service.repairStandaloneBuffer(fname, raw));
        return;
      }

      const standaloneGetMatch = pathname.match(/^\/api\/repair-standalone\/([^/]+)$/);
      if (method === 'GET' && standaloneGetMatch) {
        const token = decodeURIComponent(standaloneGetMatch[1]);
        const repPath = service.getStandaloneRepairedPath(token);
        if (!repPath || !fs.existsSync(repPath)) {
          sendJson(res, 404, { error: 'Repaired file not found' });
          return;
        }
        const data = fs.readFileSync(repPath);
        const ext = path.extname(repPath).toLowerCase();
        const dl = parsedUrl.searchParams.get('download') === '1';
        res.writeHead(200, {
          'Content-Type': MIME_BY_EXT[ext] || 'application/octet-stream',
          'Content-Length': String(data.length),
          'Content-Disposition': `${dl ? 'attachment' : 'inline'}; filename="${path.basename(repPath)}"`,
          'Cache-Control': 'no-store',
        });
        res.end(data);
        return;
      }

      // 8. Disk Cloning (.IMG)
      if (method === 'GET' && pathname === '/api/clones') {
        sendJson(res, 200, service.listCloneJobs());
        return;
      }
      if (method === 'POST' && pathname === '/api/clones/start') {
        const body = await readJsonBody<{ driveId?: string; imageName?: string }>(req);
        const job = await service.startDiskClone(
          String(body.driveId || ''),
          body.imageName ? String(body.imageName) : undefined
        );
        sendJson(res, 200, job);
        return;
      }

      // 9. Recovery to Folder & Pure-Node ZIP Bundle
      const recoverMatch = pathname.match(/^\/api\/sessions\/([^/]+)\/(recover-folder|recover-zip)$/);
      if (method === 'POST' && recoverMatch) {
        const sid = decodeURIComponent(recoverMatch[1]);
        const mode = recoverMatch[2];
        const body = await readJsonBody<{
          fileIds?: string[];
          destinationDir?: string;
          organizeByCategory?: boolean;
          autoRepair?: boolean;
        }>(req);

        const ids = Array.isArray(body.fileIds) ? body.fileIds.map(String) : [];
        if (ids.length === 0) {
          sendJson(res, 400, { error: 'Select at least one file to recover' });
          return;
        }

        if (mode === 'recover-folder') {
          const out = service.recoverToDirectory(
            sid,
            ids,
            body.destinationDir ? String(body.destinationDir) : undefined,
            body.organizeByCategory !== false
          );
          sendJson(res, 200, out);
          return;
        }

        // Pure Node ZIP Bundle (Zero archiver / archiver-utils dependency!)
        const session = service.getSession(sid);
        if (!session) {
          sendJson(res, 404, { error: 'Session not found' });
          return;
        }
        const selected = session.files.filter((f) => ids.includes(f.id));
        const zipEntries: ZipEntryInput[] = [];
        const manifest: Array<Record<string, unknown>> = [];

        for (const f of selected) {
          if (f.repairable && !f.repaired && body.autoRepair !== false) {
            service.repairCorruptedFile(sid, f.id);
          }
          const { file: updatedFile, buffer } = service.extractFileBuffer(sid, f.id);
          const folder = updatedFile.category.charAt(0).toUpperCase() + updatedFile.category.slice(1);
          zipEntries.push({
            name: `${folder}/${updatedFile.name}`,
            data: buffer,
          });
          manifest.push({
            name: updatedFile.name,
            category: updatedFile.category,
            size: buffer.length,
            sectorOffset: updatedFile.offset,
            repaired: Boolean(updatedFile.repaired),
          });
        }

        zipEntries.push({
          name: 'NexusRescue-Recovery-Manifest.json',
          data: Buffer.from(
            JSON.stringify(
              {
                recoveredBy: 'NexusRescue v2.0 — MI Softwares by Muaaz Iqbal',
                recoveredAt: new Date().toISOString(),
                sourceDrive: session.driveName,
                files: manifest,
              },
              null,
              2
            ),
            'utf8'
          ),
        });

        const zipBuf = createZipBuffer(zipEntries);
        res.writeHead(200, {
          'Content-Type': 'application/zip',
          'Content-Length': String(zipBuf.length),
          'Content-Disposition': `attachment; filename="NexusRescue_Recovered_${selected.length}_Files.zip"`,
          'Access-Control-Allow-Origin': '*',
        });
        res.end(zipBuf);
        return;
      }

      // 10. Static Frontend UI Serving inside Packaged Electron (asar-safe via fs.readFileSync!)
      if (staticDistDir && !pathname.startsWith('/api/')) {
        const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const safeCandidate = path.resolve(staticDistDir, rel);
        const fileToServe =
          safeCandidate.startsWith(path.resolve(staticDistDir)) &&
          fs.existsSync(safeCandidate) &&
          fs.statSync(safeCandidate).isFile()
            ? safeCandidate
            : path.join(staticDistDir, 'index.html');

        if (fs.existsSync(fileToServe)) {
          const ext = path.extname(fileToServe).toLowerCase();
          const content = fs.readFileSync(fileToServe);
          res.writeHead(200, {
            'Content-Type': MIME_BY_EXT[ext] || 'application/octet-stream',
            'Content-Length': String(content.length),
            'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
          });
          res.end(content);
          return;
        }
      }

      sendJson(res, 404, { error: `Route not found: ${method} ${pathname}` });
    } catch (err) {
      if (!res.headersSent) {
        sendJson(res, 400, { error: (err as Error).message || 'Internal engine error' });
      }
    }
  });

  return { server, service };
}

// Run standalone backend server in dev mode (`tsx server/index.ts`)
if (typeof require !== 'undefined' && require.main === module) {
  const port = Number(process.env.API_PORT || 4177);
  const host = process.env.API_HOST || '127.0.0.1';
  const { server } = createNexusHttpServer();
  server.listen(port, host, () => {
    console.log(`[NexusRescue Engine Server] Listening on http://${host}:${port}`);
  });
}
