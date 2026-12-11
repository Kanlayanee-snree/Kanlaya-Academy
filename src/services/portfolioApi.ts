import {
  DEFAULT_PORTFOLIO_SNAPSHOT,
  type PortfolioSnapshot,
  type RoomId,
  type ZoneEffectType,
} from '../data/academyData';

const ROOM_DEFAULT_EFFECT: Record<RoomId, ZoneEffectType> = {
  'tree-of-knowledge': 'tree-blossom',
  'academic-career-hall': 'trophy-sparkle',
  'invention-laboratory': 'hologram-pulse',
  'memory-library': 'photo-memories',
  'witch-sanctuary': 'hearth-cozy',
  'observatory-quests': 'constellation',
};

function hydrateMissingEffects(snapshot: PortfolioSnapshot): PortfolioSnapshot {
  return {
    ...snapshot,
    rooms: snapshot.rooms.map((room) => {
      const defaultRoom = DEFAULT_PORTFOLIO_SNAPSHOT.rooms.find((r) => r.id === room.id);
      return {
        ...room,
        relics: room.relics.map((relic, idx) => {
          if (relic.effectType) return relic;
          const defaultRelic =
            defaultRoom?.relics.find((dr) => dr.id === relic.id) ?? defaultRoom?.relics[idx];
          return {
            ...relic,
            effectType: defaultRelic?.effectType ?? ROOM_DEFAULT_EFFECT[room.id] ?? 'book-glow',
          };
        }),
      };
    }),
  };
}

export async function fetchPortfolioSnapshot(): Promise<PortfolioSnapshot | null> {
  try {
    const res = await fetch('/api/portfolio', { credentials: 'include' });
    if (!res.ok) return null;
    const raw = (await res.json()) as PortfolioSnapshot;
    return hydrateMissingEffects(raw);
  } catch {
    return null;
  }
}

export async function fetchOwnerSession(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) return false;
    const data = (await res.json()) as { isOwner?: boolean };
    return Boolean(data.isOwner);
  } catch {
    return false;
  }
}

export async function loginOwner(passcode: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ passcode }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: err.error || 'Invalid passcode.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to reach authentication server.' };
  }
}

export async function logoutOwner(): Promise<void> {
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  } catch {
    // Ignore network errors on logout
  }
}

export async function savePortfolioSnapshot(
  snapshot: PortfolioSnapshot
): Promise<{ ok: boolean; data?: PortfolioSnapshot; error?: string }> {
  try {
    const res = await fetch('/api/portfolio', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(snapshot),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: err.error || 'Failed to save portfolio.' };
    }
    const data = (await res.json()) as PortfolioSnapshot;
    return { ok: true, data };
  } catch {
    return { ok: false, error: 'Unable to reach portfolio API.' };
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadOwnerAsset(
  file: File
): Promise<{ ok: boolean; url?: string; error?: string }> {
  try {
    const dataBase64 = await fileToBase64(file);
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ fileName: file.name, dataBase64 }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: err.error || 'Upload failed.' };
    }
    const data = (await res.json()) as { url: string };
    return { ok: true, url: data.url };
  } catch {
    return { ok: false, error: 'Unable to upload file.' };
  }
}
