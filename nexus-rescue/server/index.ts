import archiver from 'archiver';
import cors from 'cors';
import express, { Express, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { RecoveryService } from './recoveryService';
import { CloneJob, ScanMode, ScanSession } from './types';

export function createNexusApiApp(service = new RecoveryService()): {
  app: Express;
  service: RecoveryService;
} {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  const upload = multer({
    dest: service.uploadsDir,
    limits: { fileSize: 512 * 1024 * 1024 },
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      app: 'NexusRescue',
      publisher: 'MI Softwares — Muaaz Iqbal',
      license: '100% Free Forever (Unlimited Recovery)',
      engine: service.getEngineInfo(),
    });
  });

  app.get('/api/settings', (_req: Request, res: Response) => {
    res.json(service.getSettings());
  });

  app.put('/api/settings', (req: Request, res: Response) => {
    res.json(service.updateSettings(req.body || {}));
  });

  app.get('/api/drives', (_req: Request, res: Response) => {
    res.json(service.listDrives());
  });

  app.post('/api/drives/attach-path', (req: Request, res: Response) => {
    try {
      const { filePath, name } = req.body || {};
      if (!filePath) {
        res.status(400).json({ error: 'filePath is required' });
        return;
      }
      const drive = service.attachDiskImage(String(filePath), name ? String(name) : undefined);
      res.json(drive);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/drives/upload-image', upload.single('image'), (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No disk image uploaded' });
        return;
      }
      const origName = req.file.originalname || 'Uploaded_Disk.img';
      const safeName = origName.replace(/[^a-zA-Z0-9._-]+/g, '_');
      const finalPath = path.join(service.uploadsDir, `${Date.now()}_${safeName}`);
      fs.renameSync(req.file.path, finalPath);
      const drive = service.attachDiskImage(finalPath, `Attached: ${origName}`);
      res.json(drive);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/lab/reset', (_req: Request, res: Response) => {
    res.json(service.rebuildForensicLab());
  });

  // Real-Time SSE Stream for Scan Progress, Sector Map, & Disk Cloning
  app.get('/api/events', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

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
  });

  // Scan Session Endpoints
  app.get('/api/sessions', (_req: Request, res: Response) => {
    res.json(service.listSessions());
  });

  app.get('/api/sessions/:id', (req: Request, res: Response) => {
    const s = service.getSession(String(req.params.id));
    if (!s) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    res.json(s);
  });

  app.delete('/api/sessions/:id', (req: Request, res: Response) => {
    service.deleteSession(String(req.params.id));
    res.json({ ok: true });
  });

  app.post('/api/scans/start', (req: Request, res: Response) => {
    try {
      const { driveId, mode } = req.body || {};
      const scanMode: ScanMode = mode === 'quick' ? 'quick' : 'deep';
      const session = service.startScan(String(driveId), scanMode);
      res.json(session);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/scans/:id/pause', (req: Request, res: Response) => {
    try {
      res.json(service.pauseScan(String(req.params.id)));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/scans/:id/resume', (req: Request, res: Response) => {
    try {
      res.json(service.resumeScan(String(req.params.id)));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/scans/:id/cancel', (req: Request, res: Response) => {
    res.json(service.cancelScan(String(req.params.id)) || { ok: true });
  });

  // Live Preview & Forensic Hex Inspection & AI Media Header Repair
  app.get('/api/sessions/:sid/files/:fid/preview', (req: Request, res: Response) => {
    try {
      const { file, buffer } = service.extractFileBuffer(
        String(req.params.sid),
        String(req.params.fid)
      );
      res.setHeader('Content-Type', file.mime || 'application/octet-stream');
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('Cache-Control', 'no-store');
      if (req.query.download === '1') {
        res.setHeader('Content-Disposition', `attachment; filename="${file.name.replace(/"/g, '')}"`);
      } else {
        res.setHeader('Content-Disposition', `inline; filename="${file.name.replace(/"/g, '')}"`);
      }
      res.send(buffer);
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  app.get('/api/sessions/:sid/files/:fid/hex', (req: Request, res: Response) => {
    try {
      res.json(service.inspectFileHex(String(req.params.sid), String(req.params.fid)));
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  app.post('/api/sessions/:sid/files/:fid/repair', (req: Request, res: Response) => {
    try {
      res.json(service.repairCorruptedFile(String(req.params.sid), String(req.params.fid)));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Disk Cloning (.img) Endpoints
  app.get('/api/clones', (_req: Request, res: Response) => {
    res.json(service.listCloneJobs());
  });

  app.post('/api/clones/start', async (req: Request, res: Response) => {
    try {
      const { driveId, imageName } = req.body || {};
      const job = await service.startDiskClone(
        String(driveId),
        imageName ? String(imageName) : undefined
      );
      res.json(job);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Safe Recovery Endpoints (Local Directory Export + Multi-File ZIP Download)
  app.post('/api/sessions/:sid/recover-folder', (req: Request, res: Response) => {
    try {
      const { fileIds, destinationDir, organizeByCategory } = req.body || {};
      if (!Array.isArray(fileIds) || fileIds.length === 0) {
        res.status(400).json({ error: 'Select at least one file to recover' });
        return;
      }
      const out = service.recoverToDirectory(
        String(req.params.sid),
        fileIds.map(String),
        destinationDir ? String(destinationDir) : undefined,
        organizeByCategory !== false
      );
      res.json(out);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/sessions/:sid/recover-zip', (req: Request, res: Response) => {
    try {
      const sid = String(req.params.sid);
      const { fileIds, autoRepair } = req.body || {};
      const session = service.getSession(sid);
      if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }
      const ids: string[] = Array.isArray(fileIds) ? fileIds.map(String) : [];
      const selected = session.files.filter((f) => ids.includes(f.id));
      if (selected.length === 0) {
        res.status(400).json({ error: 'No matching files selected' });
        return;
      }

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="NexusRescue_Recovered_${selected.length}_Files.zip"`
      );

      const archive = archiver('zip', { zlib: { level: 6 } });
      archive.on('error', (err) => {
        if (!res.headersSent) res.status(500).end(err.message);
      });
      archive.pipe(res);

      const manifest: Array<Record<string, unknown>> = [];
      for (const f of selected) {
        if (f.repairable && !f.repaired && autoRepair !== false) {
          service.repairCorruptedFile(sid, f.id);
        }
        const { file: updatedFile, buffer } = service.extractFileBuffer(sid, f.id);
        const folder = updatedFile.category.charAt(0).toUpperCase() + updatedFile.category.slice(1);
        archive.append(buffer, { name: `${folder}/${updatedFile.name}` });
        manifest.push({
          name: updatedFile.name,
          category: updatedFile.category,
          size: buffer.length,
          sectorOffset: updatedFile.offset,
          repaired: Boolean(updatedFile.repaired),
        });
      }

      archive.append(
        JSON.stringify(
          {
            recoveredBy: 'NexusRescue v1.0 — MI Softwares by Muaaz Iqbal',
            recoveredAt: new Date().toISOString(),
            sourceDrive: session.driveName,
            files: manifest,
          },
          null,
          2
        ),
        { name: 'NexusRescue-Recovery-Manifest.json' }
      );

      void archive.finalize();
    } catch (err) {
      if (!res.headersSent) {
        res.status(400).json({ error: (err as Error).message });
      }
    }
  });

  return { app, service };
}

// Run standalone backend server when invoked directly via `tsx server/index.ts`
if (require.main === module) {
  const port = Number(process.env.API_PORT || 4177);
  const host = process.env.API_HOST || '127.0.0.1';
  const { app } = createNexusApiApp();
  app.listen(port, host, () => {
    console.log(`[NexusRescue Backend] Listening on http://${host}:${port}`);
  });
}
