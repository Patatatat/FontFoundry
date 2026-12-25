import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { FontDatabase } from '../electron/services/database';

const tempDirs: string[] = [];

function createTempDbPath(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fontfoundry-db-test-'));
  tempDirs.push(dir);
  return path.join(dir, 'fontfoundry.sqlite');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('FontDatabase persistence and CRUD', () => {
  it('persists library fonts, favorites, collections, installed records, and settings across restarts', async () => {
    const dbPath = createTempDbPath();
    const db1 = await FontDatabase.open(dbPath);

    const font = db1.insertLibraryFont({
      sha256: 'a'.repeat(64),
      fileName: 'inter-regular.ttf',
      storedPath: '/virtual/library/inter-regular.ttf',
      format: 'ttf',
      fileSize: 123456,
      installable: true,
      family: 'Inter',
      name: 'Inter Regular',
      subfamily: 'Regular',
      category: 'sans-serif',
      designer: 'Rasmus Andersson',
      foundry: 'rsms',
      weight: 400,
      style: 'normal',
      subsets: ['latin', 'latin-ext'],
      glyphCount: 2500,
      version: '4.0',
      license: 'OFL-1.1',
      licenseUrl: 'https://openfontlicense.org/',
      source: 'Local Import',
      sourceUrl: null,
    });

    // Duplicate sha256 lookup
    expect(db1.findLibraryFontBySha256('a'.repeat(64))?.id).toBe(font.id);

    // Favorites
    db1.toggleLibraryFavorite(font.id);
    db1.toggleCatalogFavorite('fraunces');

    // Collections CRUD
    const col = db1.createCollection({ name: 'Modern UI', description: 'Clean UI fonts', color: '#2E5E99' });
    db1.addFontToCollection(col.id, 'library', font.id);
    db1.addFontToCollection(col.id, 'catalog', 'fraunces');
    db1.updateCollection(col.id, { name: 'Modern UI v2' });

    // Installed font record
    db1.recordInstalledFont({
      libraryFontId: font.id,
      fontName: font.name,
      installedPath: '/virtual/user-fonts/inter-regular.ttf',
      registryName: 'Inter Regular (TrueType)',
      platform: 'linux',
      managedByFontFoundry: true,
    });

    // Settings
    db1.updateSettings({ theme: 'dark', offlineMode: true, defaultPreviewSize: 48 });

    // Close DB completely to simulate app shutdown
    db1.close();

    // Reopen fresh instance from disk to simulate app restart
    const db2 = await FontDatabase.open(dbPath);
    const reloadedFonts = db2.getAllLibraryFonts();
    expect(reloadedFonts).toHaveLength(1);
    expect(reloadedFonts[0].name).toBe('Inter Regular');
    expect(reloadedFonts[0].isFavorite).toBe(true);
    expect(reloadedFonts[0].installedRecord?.registryName).toBe('Inter Regular (TrueType)');

    expect(db2.getCatalogFavorites()).toEqual(['fraunces']);

    const reloadedCols = db2.getAllCollections();
    expect(reloadedCols).toHaveLength(1);
    expect(reloadedCols[0].name).toBe('Modern UI v2');
    expect(reloadedCols[0].items).toHaveLength(2);

    const reloadedSettings = db2.getSettings();
    expect(reloadedSettings.theme).toBe('dark');
    expect(reloadedSettings.offlineMode).toBe(true);
    expect(reloadedSettings.defaultPreviewSize).toBe(48);

    // Export and import backup roundtrip
    const backup = db2.exportBackup();
    expect(backup.collections).toHaveLength(1);
    expect(backup.catalogFavorites).toEqual(['fraunces']);
    // Ensure backup never contains local file paths
    expect(JSON.stringify(backup)).not.toContain('/virtual/');

    db2.deleteCollection(col.id);
    expect(db2.getAllCollections()).toHaveLength(0);
    const imported = db2.importBackup(backup);
    expect(imported.collectionsAdded).toBe(1);
    expect(db2.getAllCollections()[0].items).toHaveLength(2);

    db2.close();
  });

  it('cascades collection item cleanup when deleting a library font', async () => {
    const dbPath = createTempDbPath();
    const db = await FontDatabase.open(dbPath);
    const font = db.insertLibraryFont({
      sha256: 'b'.repeat(64),
      fileName: 'sample.otf',
      storedPath: '/tmp/sample.otf',
      format: 'otf',
      fileSize: 500,
      installable: true,
      family: 'Sample',
      name: 'Sample Regular',
      subfamily: 'Regular',
      category: null,
      designer: null,
      foundry: null,
      weight: null,
      style: 'normal',
      subsets: [],
      glyphCount: null,
      version: null,
      license: null,
      licenseUrl: null,
      source: 'Local Import',
      sourceUrl: null,
    });
    const col = db.createCollection({ name: 'Test' });
    db.addFontToCollection(col.id, 'library', font.id);
    expect(db.getCollectionById(col.id)?.items).toHaveLength(1);

    db.deleteLibraryFont(font.id);
    expect(db.getAllLibraryFonts()).toHaveLength(0);
    expect(db.getCollectionById(col.id)?.items).toHaveLength(0);
    db.close();
  });
});
