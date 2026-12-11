import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_PORTFOLIO_SNAPSHOT } from '../src/data/academyData';
import {
  getSupabaseConfig,
  readPortfolioSnapshot,
  uploadPortfolioAsset,
  writePortfolioSnapshot,
} from './storage';

describe('server/storage (Supabase adapter + local fallback)', () => {
  it('returns null when Supabase env vars are missing', () => {
    expect(getSupabaseConfig({})).toBeNull();
    expect(
      getSupabaseConfig({
        SUPABASE_URL: 'https://demo.supabase.co/',
        SUPABASE_SERVICE_ROLE_KEY: 'secret-role-key',
      })
    ).toEqual({
      url: 'https://demo.supabase.co',
      serviceRoleKey: 'secret-role-key',
      bucket: 'portfolio-assets',
    });
  });

  it('reads and seeds portfolio snapshot via Supabase REST when configured', async () => {
    const env = {
      SUPABASE_URL: 'https://demo.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-key',
    };
    const mockFetch = vi
      .fn<typeof fetch>()
      // 1) Initial GET returns empty rows
      .mockResolvedValueOnce(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      // 2) Auto-seed POST succeeds
      .mockResolvedValueOnce(new Response(null, { status: 201 }));

    const result = await readPortfolioSnapshot(env, mockFetch);
    expect(result.profile.ownerName).toBe(DEFAULT_PORTFOLIO_SNAPSHOT.profile.ownerName);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0]?.[0]).toBe(
      'https://demo.supabase.co/rest/v1/portfolio_snapshots?id=eq.main&select=snapshot'
    );
    expect(mockFetch.mock.calls[1]?.[0]).toBe(
      'https://demo.supabase.co/rest/v1/portfolio_snapshots'
    );
  });

  it('writes portfolio snapshot and uploads assets to Supabase Storage', async () => {
    const env = {
      SUPABASE_URL: 'https://demo.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-key',
      SUPABASE_STORAGE_BUCKET: 'kanlaya-assets',
    };
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 200 }));

    await writePortfolioSnapshot(DEFAULT_PORTFOLIO_SNAPSHOT, env, mockFetch);
    expect(mockFetch).toHaveBeenCalledWith(
      'https://demo.supabase.co/rest/v1/portfolio_snapshots',
      expect.objectContaining({ method: 'POST' })
    );

    const uploaded = await uploadPortfolioAsset(
      '123-resume.pdf',
      Buffer.from('%PDF-1.4'),
      'application/pdf',
      env,
      mockFetch
    );
    expect(uploaded).toEqual({
      url: 'https://demo.supabase.co/storage/v1/object/public/kanlaya-assets/123-resume.pdf',
      fileName: '123-resume.pdf',
    });
  });
});
