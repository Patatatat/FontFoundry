import type { CatalogFont, CatalogSyncResult, FontCategory, FontStyle } from '../../src/shared/types';
import { isVerifiedOpenLicense } from '../../src/shared/fontUtils';
import type { FontDatabase } from './database';

interface FontsourceEntry {
  id: string;
  family: string;
  subsets: string[];
  weights: number[];
  styles: string[];
  defSubset?: string;
  variable?: boolean;
  category: string;
  license?: {
    type?: string;
    url?: string;
    attribution?: string;
  };
}

function mapCategory(raw: string): FontCategory {
  const lower = (raw ?? '').toLowerCase();
  if (lower === 'serif') return 'serif';
  if (lower === 'display') return 'display';
  if (lower === 'monospace') return 'monospace';
  if (lower === 'handwriting') return 'handwriting';
  return 'sans-serif';
}

function mapStyles(styles: string[]): FontStyle[] {
  const out: FontStyle[] = [];
  if (styles.includes('normal')) out.push('normal');
  if (styles.includes('italic')) out.push('italic');
  return out.length > 0 ? out : ['normal'];
}

/**
 * Syncs additional open-license fonts from Fontsource's free public API.
 * Strictly filters to verified open-source licenses. Never runs when Offline Mode is enabled.
 */
export async function syncFontsourceCatalog(db: FontDatabase, limit = 180): Promise<CatalogSyncResult> {
  if (db.getSettings().offlineMode) {
    return {
      ok: false,
      syncedCount: 0,
      syncedAt: null,
      error: 'Offline-Only Mode is enabled. Disable it in Settings to sync the online open-license catalog.',
    };
  }

  try {
    const res = await fetch('https://api.fontsource.org/v1/fonts', {
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      return {
        ok: false,
        syncedCount: 0,
        syncedAt: null,
        error: `Catalog server returned HTTP ${res.status}.`,
      };
    }

    const data = (await res.json()) as unknown;
    if (!Array.isArray(data)) {
      return { ok: false, syncedCount: 0, syncedAt: null, error: 'Unexpected catalog response format.' };
    }

    const verified: CatalogFont[] = [];
    for (const raw of data as FontsourceEntry[]) {
      if (verified.length >= limit) break;
      if (!raw || typeof raw.id !== 'string' || typeof raw.family !== 'string') continue;
      const licenseType = raw.license?.type ?? null;
      if (!isVerifiedOpenLicense(licenseType)) continue;
      const licenseUrl = raw.license?.url ?? 'https://openfontlicense.org/';
      const encodedFamily = encodeURIComponent(raw.family);

      verified.push({
        id: raw.id,
        name: raw.family,
        family: raw.family,
        category: mapCategory(raw.category),
        tags: [raw.category, ...(raw.variable ? ['variable'] : [])].filter(Boolean),
        designer: null,
        foundry: null,
        weights: Array.isArray(raw.weights) && raw.weights.length > 0 ? raw.weights : [400],
        styles: Array.isArray(raw.styles) ? mapStyles(raw.styles) : ['normal'],
        subsets: Array.isArray(raw.subsets) && raw.subsets.length > 0 ? raw.subsets : ['latin'],
        license: licenseType!,
        licenseUrl,
        source: 'Fontsource / Google Fonts',
        sourceUrl: `https://fonts.google.com/specimen/${encodedFamily}`,
        googleFontsFamily: raw.family,
        isVariable: Boolean(raw.variable),
        description: null,
      });
    }

    const syncedAt = db.saveSyncedCatalog(verified);
    return {
      ok: true,
      syncedCount: verified.length,
      syncedAt,
    };
  } catch (err) {
    return {
      ok: false,
      syncedCount: 0,
      syncedAt: null,
      error: `Sync failed: ${err instanceof Error ? err.message : 'network unavailable'}.`,
    };
  }
}
