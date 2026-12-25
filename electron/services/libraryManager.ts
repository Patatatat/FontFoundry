import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { CatalogFont, FontCategory, ImportResult, LibraryFont } from '../../src/shared/types';
import { getGoogleFontsCssUrl } from '../../src/shared/catalog';
import { slugifyFontId } from '../../src/shared/fontUtils';
import type { FontDatabase } from './database';
import { parseFontBuffer, SUPPORTED_FONT_EXTENSIONS } from './fontParser';

function collectFontFilesRecursive(dirPath: string, results: string[] = []): string[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectFontFilesRecursive(full, results);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if ((SUPPORTED_FONT_EXTENSIONS as readonly string[]).includes(ext)) {
        results.push(full);
      }
    }
  }
  return results;
}

export class LibraryManager {
  private db: FontDatabase;
  private libraryDir: string;

  constructor(db: FontDatabase, libraryDir: string) {
    this.db = db;
    this.libraryDir = libraryDir;
    fs.mkdirSync(this.libraryDir, { recursive: true });
  }

  getLibraryDir(): string {
    return this.libraryDir;
  }

  async importFiles(inputPaths: string[]): Promise<ImportResult> {
    const result: ImportResult = { imported: [], duplicates: [], failed: [] };

    const expandedPaths: string[] = [];
    for (const p of inputPaths) {
      if (!p) continue;
      try {
        const stat = fs.statSync(p);
        if (stat.isDirectory()) {
          expandedPaths.push(...collectFontFilesRecursive(p));
        } else if (stat.isFile()) {
          expandedPaths.push(p);
        }
      } catch {
        result.failed.push({ fileName: path.basename(p), reason: 'File or folder could not be accessed.' });
      }
    }

    for (const filePath of expandedPaths) {
      const fileName = path.basename(filePath);
      try {
        const buffer = fs.readFileSync(filePath);
        const imported = await this.importBuffer(buffer, fileName, {
          source: 'Local Import',
          sourceUrl: null,
        });
        if (imported.duplicate) {
          result.duplicates.push({ fileName, existingName: imported.font.name });
        } else {
          result.imported.push(imported.font);
        }
      } catch (err) {
        result.failed.push({
          fileName,
          reason: err instanceof Error ? err.message : 'Unexpected import error.',
        });
      }
    }

    return result;
  }

  async importBuffer(
    buffer: Buffer,
    fileName: string,
    meta?: {
      category?: FontCategory | null;
      license?: string | null;
      licenseUrl?: string | null;
      designer?: string | null;
      foundry?: string | null;
      source?: string | null;
      sourceUrl?: string | null;
    }
  ): Promise<{ font: LibraryFont; duplicate: boolean }> {
    const parsed = await parseFontBuffer(buffer, fileName);
    const existing = this.db.findLibraryFontBySha256(parsed.sha256);
    if (existing) {
      return { font: existing, duplicate: true };
    }

    fs.mkdirSync(this.libraryDir, { recursive: true });
    const safeBase = slugifyFontId(path.basename(fileName, path.extname(fileName))) || 'font';
    const shortHash = crypto.createHash('sha256').update(parsed.sha256).digest('hex').slice(0, 8);
    const storedFileName = `${safeBase}-${shortHash}.${parsed.format}`;
    const storedPath = path.join(this.libraryDir, storedFileName);
    fs.writeFileSync(storedPath, buffer);

    const font = this.db.insertLibraryFont({
      sha256: parsed.sha256,
      fileName: `${safeBase}.${parsed.format}`,
      storedPath,
      format: parsed.format,
      fileSize: parsed.fileSize,
      installable: parsed.installable,
      family: parsed.family,
      name: parsed.fullName,
      subfamily: parsed.subfamily,
      category: meta?.category ?? null,
      designer: parsed.designer ?? meta?.designer ?? null,
      foundry: parsed.foundry ?? meta?.foundry ?? null,
      weight: parsed.weight,
      style: parsed.style,
      subsets: parsed.subsets,
      glyphCount: parsed.glyphCount,
      version: parsed.version,
      license: parsed.license ?? meta?.license ?? null,
      licenseUrl: parsed.licenseUrl ?? meta?.licenseUrl ?? null,
      source: meta?.source ?? 'Local Import',
      sourceUrl: meta?.sourceUrl ?? null,
    });

    return { font, duplicate: false };
  }

  /**
   * Downloads a real installable TTF from Google Fonts CSS2 using a desktop User-Agent
   * that serves TrueType binaries (never WOFF2-only). Falls back with a clear error offline.
   */
  async downloadCatalogFont(
    catalogFont: CatalogFont
  ): Promise<{ ok: boolean; font?: LibraryFont; duplicate?: boolean; error?: string }> {
    try {
      const settings = this.db.getSettings();
      if (settings.offlineMode) {
        return {
          ok: false,
          error: 'Offline-Only Mode is enabled in Settings. Disable it to download open-source fonts.',
        };
      }

      const defaultWeight = catalogFont.weights.includes(400) ? 400 : catalogFont.weights[0] ?? 400;
      const cssUrl = getGoogleFontsCssUrl({
        googleFontsFamily: catalogFont.googleFontsFamily,
        weights: [defaultWeight],
        styles: ['normal'],
      });

      // Google Fonts serves direct TTF URLs to non-WOFF2 User-Agents
      const cssRes = await fetch(cssUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; FontFoundry/1.0)',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!cssRes.ok) {
        return { ok: false, error: `Could not reach ${catalogFont.source} (HTTP ${cssRes.status}).` };
      }

      const cssText = await cssRes.text();
      const ttfMatch = cssText.match(/url\((https:\/\/[^)]+\.(?:ttf|otf))\)/i);
      const anyMatch = cssText.match(/url\((https:\/\/[^)]+\.(?:woff2|woff))\)/i);
      const fontUrl = ttfMatch?.[1] ?? anyMatch?.[1];
      if (!fontUrl) {
        return { ok: false, error: 'Could not locate a downloadable font binary URL from the upstream stylesheet.' };
      }

      const fontRes = await fetch(fontUrl, { signal: AbortSignal.timeout(20000) });
      if (!fontRes.ok) {
        return { ok: false, error: `Failed to download font file (HTTP ${fontRes.status}).` };
      }

      const ext = path.extname(new URL(fontUrl).pathname).toLowerCase() || '.ttf';
      const arrayBuf = await fontRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      const fileName = `${slugifyFontId(catalogFont.name)}-${defaultWeight}${ext}`;

      const { font, duplicate } = await this.importBuffer(buffer, fileName, {
        category: catalogFont.category,
        license: catalogFont.license,
        licenseUrl: catalogFont.licenseUrl,
        designer: catalogFont.designer,
        foundry: catalogFont.foundry,
        source: catalogFont.source,
        sourceUrl: catalogFont.sourceUrl,
      });

      return { ok: true, font, duplicate };
    } catch (err) {
      return {
        ok: false,
        error: `Download failed: ${err instanceof Error ? err.message : 'network error'}.`,
      };
    }
  }

  getFontBinary(libraryFontId: string): { data: Uint8Array; format: 'ttf' | 'otf' | 'woff' | 'woff2' } | null {
    const font = this.db.getLibraryFontById(libraryFontId);
    if (!font || !fs.existsSync(font.storedPath)) return null;
    const buf = fs.readFileSync(font.storedPath);
    return { data: new Uint8Array(buf), format: font.format };
  }

  removeFont(libraryFontId: string): { ok: boolean; error?: string } {
    const font = this.db.getLibraryFontById(libraryFontId);
    if (!font) {
      return { ok: false, error: 'Font not found in library.' };
    }
    if (font.installedRecord) {
      return {
        ok: false,
        error: 'This font is currently installed on your system. Uninstall it first from Installed Fonts before removing it from your library.',
      };
    }
    try {
      if (fs.existsSync(font.storedPath)) {
        fs.unlinkSync(font.storedPath);
      }
    } catch {
      // Proceed removing DB entry even if file was already cleaned up externally
    }
    this.db.deleteLibraryFont(libraryFontId);
    return { ok: true };
  }
}
