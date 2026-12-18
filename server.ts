import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import type { Request, Response } from 'express';

interface EmbeddedAsset {
  mime: string;
  data: string;
}

const embeddedAssets = (
  globalThis as { __EMBEDDED_DIST__?: Record<string, EmbeddedAsset> }
).__EMBEDDED_DIST__;

const isStandaloneExe = Boolean(embeddedAssets);
const PORT = Number(process.env.PORT) || 3000;
const HOST = isStandaloneExe ? '127.0.0.1' : '0.0.0.0';
const BASE_DIR = isStandaloneExe ? path.dirname(process.execPath) : process.cwd();
const DATA_DIR = path.resolve(BASE_DIR, 'data');
const DB_FILE_PATH = path.resolve(DATA_DIR, 'ledger-db.json');
const TMP_FILE_PATH = path.resolve(DATA_DIR, 'ledger-db.json.tmp');

const ALLOWED_THEMES = new Set([
  'neutral-violet',
  'purple-mood',
  'forest-emerald',
  'midnight-slate',
]);

interface DatabasePayload {
  people: unknown[];
  meetings: unknown[];
  actionItems: unknown[];
  dailyTasks: unknown[];
  theme?: string;
  updatedAt?: string;
}

// Strict path confinement guard
function assertSafeDataPath(targetPath: string): void {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid database file path');
  }
}

function isValidDatabasePayload(body: unknown): body is DatabasePayload {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return false;
  }
  const candidate = body as Record<string, unknown>;
  if (
    !Array.isArray(candidate.people) ||
    !Array.isArray(candidate.meetings) ||
    !Array.isArray(candidate.actionItems) ||
    !Array.isArray(candidate.dailyTasks)
  ) {
    return false;
  }
  if (
    candidate.theme !== undefined &&
    (typeof candidate.theme !== 'string' || !ALLOWED_THEMES.has(candidate.theme))
  ) {
    return false;
  }
  return true;
}

// Serialize writes so rapid updates never race or corrupt the database file
let writeQueue: Promise<void> = Promise.resolve();

async function readDatabaseFile(): Promise<DatabasePayload | null> {
  assertSafeDataPath(DB_FILE_PATH);
  try {
    const raw = await fs.readFile(DB_FILE_PATH, 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    if (isValidDatabasePayload(parsed)) {
      return parsed;
    }
    return null;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }
    throw err;
  }
}

function writeDatabaseFile(payload: DatabasePayload): Promise<void> {
  assertSafeDataPath(DB_FILE_PATH);
  assertSafeDataPath(TMP_FILE_PATH);

  const sanitized: DatabasePayload = {
    people: payload.people,
    meetings: payload.meetings,
    actionItems: payload.actionItems,
    dailyTasks: payload.dailyTasks,
    ...(payload.theme ? { theme: payload.theme } : {}),
    updatedAt: new Date().toISOString(),
  };

  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(TMP_FILE_PATH, JSON.stringify(sanitized, null, 2), 'utf-8');
    await fs.rename(TMP_FILE_PATH, DB_FILE_PATH);
  });

  return writeQueue;
}

function openBrowserOnce(url: string): void {
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // Browser auto-open is best-effort
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/db', async (_req: Request, res: Response) => {
    try {
      const data = await readDatabaseFile();
      if (!data) {
        res.json({ exists: false, data: null });
        return;
      }
      res.json({
        exists: true,
        data: {
          people: data.people,
          meetings: data.meetings,
          actionItems: data.actionItems,
          dailyTasks: data.dailyTasks,
        },
        theme: data.theme || null,
        updatedAt: data.updatedAt || null,
      });
    } catch (err) {
      console.error('Failed to read database file:', err);
      res.status(500).json({ error: 'Failed to read database file' });
    }
  });

  app.put('/api/db', async (req: Request, res: Response) => {
    if (!isValidDatabasePayload(req.body)) {
      res.status(400).json({ error: 'Invalid database payload' });
      return;
    }

    try {
      await writeDatabaseFile(req.body);
      res.json({ ok: true });
    } catch (err) {
      console.error('Failed to write database file:', err);
      res.status(500).json({ error: 'Failed to write database file' });
    }
  });

  if (embeddedAssets) {
    app.use((req: Request, res: Response, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      const requested = req.path === '/' ? '/index.html' : req.path;
      const asset = Object.prototype.hasOwnProperty.call(embeddedAssets, requested)
        ? embeddedAssets[requested]
        : embeddedAssets['/index.html'];

      if (!asset) {
        res.status(404).send('Not found');
        return;
      }

      res.setHeader('Content-Type', asset.mime);
      res.send(Buffer.from(asset.data, 'base64'));
    });
  } else if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    const localUrl = `http://localhost:${PORT}`;
    console.log(`1:1 Ledger running at ${localUrl}`);
    console.log(`Database file: ${DB_FILE_PATH}`);
    if (isStandaloneExe) {
      console.log('Press Ctrl+C or close this window to stop.');
      openBrowserOnce(localUrl);
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
