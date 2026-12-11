import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import type { PortfolioSnapshot } from '../src/data/academyData.js';
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getOwnerPasscode,
  getSessionSecret,
  parseCookieHeader,
  verifyPasscode,
  verifySessionToken,
} from './auth.js';
import {
  readPortfolioSnapshot,
  uploadPortfolioAsset,
  writePortfolioSnapshot,
} from './storage.js';

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function isOwnerRequest(req: Request): boolean {
  const cookies = parseCookieHeader(req.headers.cookie);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME], getSessionSecret());
}

function requireOwner(req: Request, res: Response, next: NextFunction): void {
  if (!isOwnerRequest(req)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  next();
}

function sanitizeFilename(original: string): { safeName: string; ext: string } | null {
  const base = path.basename(original).replace(/[^a-zA-Z0-9._-]/g, '_');
  const ext = path.extname(base).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return null;
  }
  const stem = path.basename(base, ext).slice(0, 48) || 'asset';
  const unique = `${Date.now()}-${stem}${ext}`;
  return { safeName: unique, ext };
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    res.json({ isOwner: isOwnerRequest(req) });
  });

  app.post('/api/auth/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (!verifyPasscode(passcode, getOwnerPasscode())) {
      res.status(401).json({ error: 'Invalid owner passcode.' });
      return;
    }

    const token = createSessionToken(getSessionSecret());
    const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secureFlag}`
    );
    res.json({ isOwner: true });
  });

  app.post('/api/auth/logout', (_req, res) => {
    const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`
    );
    res.json({ isOwner: false });
  });

  app.get('/api/portfolio', async (_req, res) => {
    try {
      const snapshot = await readPortfolioSnapshot();
      res.json(snapshot);
    } catch {
      res.status(500).json({ error: 'Failed to load portfolio data.' });
    }
  });

  app.put('/api/portfolio', requireOwner, async (req, res) => {
    const body = req.body as Partial<PortfolioSnapshot> | undefined;
    if (!body || !body.profile || !body.resume || !Array.isArray(body.rooms)) {
      res.status(400).json({ error: 'Invalid portfolio payload.' });
      return;
    }
    const nextSnapshot: PortfolioSnapshot = {
      profile: body.profile,
      resume: body.resume,
      rooms: body.rooms,
      learningMilestones: Array.isArray(body.learningMilestones) ? body.learningMilestones : [],
    };
    try {
      await writePortfolioSnapshot(nextSnapshot);
      res.json(nextSnapshot);
    } catch {
      res.status(500).json({ error: 'Failed to save portfolio data.' });
    }
  });

  app.post('/api/upload', requireOwner, async (req, res) => {
    const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName : '';
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';

    const parsed = sanitizeFilename(fileName);
    if (!parsed) {
      res.status(400).json({ error: 'Unsupported file type. Allowed: PDF, PNG, JPG, WEBP.' });
      return;
    }

    const cleanBase64 = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    if (!cleanBase64) {
      res.status(400).json({ error: 'Missing file payload.' });
      return;
    }

    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'File size must be between 1 byte and 10 MB.' });
      return;
    }

    try {
      const uploaded = await uploadPortfolioAsset(
        parsed.safeName,
        buffer,
        MIME_BY_EXT[parsed.ext] || 'application/octet-stream'
      );
      res.json(uploaded);
    } catch {
      res.status(500).json({ error: 'Failed to upload asset.' });
    }
  });

  return app;
}
