import fs from 'fs';
import path from 'path';
import { DEFAULT_PORTFOLIO_SNAPSHOT } from '../src/data/academyData.js';
import type { PortfolioSnapshot } from '../src/data/academyData.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DATA_FILE = path.join(ROOT_DIR, 'data', 'portfolio.json');
const UPLOADS_DIR = path.join(ROOT_DIR, 'public', 'uploads');
const SNAPSHOT_ROW_ID = 'main';

export interface SupabaseConfig {
  url: string;
  serviceRoleKey: string;
  bucket: string;
}

export function getSupabaseConfig(env: NodeJS.ProcessEnv = process.env): SupabaseConfig | null {
  const url = env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    return null;
  }
  return {
    url,
    serviceRoleKey,
    bucket: env.SUPABASE_STORAGE_BUCKET?.trim() || 'portfolio-assets',
  };
}

function normalizeSnapshot(parsed: Partial<PortfolioSnapshot>): PortfolioSnapshot {
  return {
    profile: parsed.profile ?? DEFAULT_PORTFOLIO_SNAPSHOT.profile,
    resume: parsed.resume ?? DEFAULT_PORTFOLIO_SNAPSHOT.resume,
    rooms:
      Array.isArray(parsed.rooms) && parsed.rooms.length > 0
        ? parsed.rooms
        : DEFAULT_PORTFOLIO_SNAPSHOT.rooms,
    learningMilestones: Array.isArray(parsed.learningMilestones)
      ? parsed.learningMilestones
      : DEFAULT_PORTFOLIO_SNAPSHOT.learningMilestones,
  };
}

function ensureLocalDirs(): void {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function readLocalPortfolio(): PortfolioSnapshot {
  ensureLocalDirs();
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_PORTFOLIO_SNAPSHOT, null, 2), 'utf8');
    return DEFAULT_PORTFOLIO_SNAPSHOT;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return normalizeSnapshot(JSON.parse(raw) as Partial<PortfolioSnapshot>);
  } catch {
    return DEFAULT_PORTFOLIO_SNAPSHOT;
  }
}

function writeLocalPortfolio(snapshot: PortfolioSnapshot): void {
  ensureLocalDirs();
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(snapshot, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function supabaseHeaders(cfg: SupabaseConfig, extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: cfg.serviceRoleKey,
    Authorization: `Bearer ${cfg.serviceRoleKey}`,
    ...extra,
  };
}

export async function readPortfolioSnapshot(
  env: NodeJS.ProcessEnv = process.env,
  fetchFn: typeof fetch = fetch
): Promise<PortfolioSnapshot> {
  const cfg = getSupabaseConfig(env);
  if (!cfg) {
    return readLocalPortfolio();
  }

  const res = await fetchFn(
    `${cfg.url}/rest/v1/portfolio_snapshots?id=eq.${SNAPSHOT_ROW_ID}&select=snapshot`,
    { headers: supabaseHeaders(cfg) }
  );
  if (!res.ok) {
    throw new Error(`Supabase read failed (${res.status})`);
  }

  const rows = (await res.json()) as Array<{ snapshot?: Partial<PortfolioSnapshot> }>;
  if (!Array.isArray(rows) || rows.length === 0 || !rows[0]?.snapshot) {
    await writePortfolioSnapshot(DEFAULT_PORTFOLIO_SNAPSHOT, env, fetchFn);
    return DEFAULT_PORTFOLIO_SNAPSHOT;
  }
  return normalizeSnapshot(rows[0].snapshot);
}

export async function writePortfolioSnapshot(
  snapshot: PortfolioSnapshot,
  env: NodeJS.ProcessEnv = process.env,
  fetchFn: typeof fetch = fetch
): Promise<void> {
  const cfg = getSupabaseConfig(env);
  if (!cfg) {
    writeLocalPortfolio(snapshot);
    return;
  }

  const res = await fetchFn(`${cfg.url}/rest/v1/portfolio_snapshots`, {
    method: 'POST',
    headers: supabaseHeaders(cfg, {
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify({
      id: SNAPSHOT_ROW_ID,
      snapshot,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!res.ok) {
    throw new Error(`Supabase write failed (${res.status})`);
  }
}

export async function uploadPortfolioAsset(
  safeName: string,
  buffer: Buffer,
  contentType: string,
  env: NodeJS.ProcessEnv = process.env,
  fetchFn: typeof fetch = fetch
): Promise<{ url: string; fileName: string }> {
  const cfg = getSupabaseConfig(env);
  if (!cfg) {
    ensureLocalDirs();
    const targetPath = path.join(UPLOADS_DIR, safeName);
    fs.writeFileSync(targetPath, buffer);
    return {
      url: `/uploads/${safeName}`,
      fileName: safeName,
    };
  }

  const res = await fetchFn(`${cfg.url}/storage/v1/object/${cfg.bucket}/${safeName}`, {
    method: 'POST',
    headers: supabaseHeaders(cfg, {
      'Content-Type': contentType,
      'x-upsert': 'true',
    }),
    body: new Uint8Array(buffer),
  });
  if (!res.ok) {
    throw new Error(`Supabase storage upload failed (${res.status})`);
  }

  return {
    url: `${cfg.url}/storage/v1/object/public/${cfg.bucket}/${safeName}`,
    fileName: safeName,
  };
}
