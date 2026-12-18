import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Request, Response } from 'express';

const PORT = 3000;
const HOST = '0.0.0.0';
const DATA_DIR = path.resolve(process.cwd(), 'data');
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

  if (process.env.NODE_ENV !== 'production') {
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
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`1:1 Ledger server running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
