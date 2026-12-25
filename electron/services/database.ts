import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import type {
  AppSettings,
  BackupPayload,
  CatalogFont,
  Collection,
  CollectionItem,
  FontCategory,
  FontFormat,
  FontRefType,
  FontStyle,
  InstalledFontRecord,
  LibraryFont,
} from '../../src/shared/types';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  offlineMode: false,
  defaultPreviewText: 'Sphinx of black quartz, judge my vow.',
  defaultPreviewSize: 36,
  confirmBeforeInstall: true,
  confirmBeforeUninstall: true,
};

let cachedSqlModule: SqlJsStatic | null = null;

function resolveSqlWasmPath(): string {
  const candidates = [
    path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
    path.join(__dirname, '..', '..', '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
    path.join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
  ];
  // Packaged Electron asarUnpack path
  const resourcesPath = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
  if (resourcesPath) {
    candidates.unshift(
      path.join(resourcesPath, 'app.asar.unpacked', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
      path.join(resourcesPath, 'sql-wasm.wasm')
    );
  }
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return require.resolve('sql.js/dist/sql-wasm.wasm');
}

async function getSql(): Promise<SqlJsStatic> {
  if (!cachedSqlModule) {
    const wasmPath = resolveSqlWasmPath();
    cachedSqlModule = await initSqlJs({
      locateFile: () => wasmPath,
    });
  }
  return cachedSqlModule;
}

export interface InsertLibraryFontInput {
  sha256: string;
  fileName: string;
  storedPath: string;
  format: FontFormat;
  fileSize: number;
  installable: boolean;
  family: string;
  name: string;
  subfamily: string | null;
  category: FontCategory | null;
  designer: string | null;
  foundry: string | null;
  weight: number | null;
  style: FontStyle;
  subsets: string[];
  glyphCount: number | null;
  version: string | null;
  license: string | null;
  licenseUrl: string | null;
  source: string | null;
  sourceUrl: string | null;
}

export class FontDatabase {
  private db: Database;
  private dbPath: string;
  private closed = false;

  private constructor(db: Database, dbPath: string) {
    this.db = db;
    this.dbPath = dbPath;
  }

  static async open(dbPath: string): Promise<FontDatabase> {
    const SQL = await getSql();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    let db: Database;
    if (fs.existsSync(dbPath)) {
      const fileData = fs.readFileSync(dbPath);
      db = new SQL.Database(fileData);
    } else {
      db = new SQL.Database();
    }
    const instance = new FontDatabase(db, dbPath);
    instance.initSchema();
    instance.persist();
    return instance;
  }

  private initSchema(): void {
    this.db.run(`PRAGMA foreign_keys = ON;`);
    this.db.run(`
      CREATE TABLE IF NOT EXISTS library_fonts (
        id TEXT PRIMARY KEY,
        sha256 TEXT NOT NULL UNIQUE,
        file_name TEXT NOT NULL,
        stored_path TEXT NOT NULL,
        format TEXT NOT NULL,
        file_size INTEGER NOT NULL,
        installable INTEGER NOT NULL,
        family TEXT NOT NULL,
        name TEXT NOT NULL,
        subfamily TEXT,
        category TEXT,
        designer TEXT,
        foundry TEXT,
        weight INTEGER,
        style TEXT NOT NULL DEFAULT 'normal',
        subsets_json TEXT NOT NULL DEFAULT '[]',
        glyph_count INTEGER,
        version TEXT,
        license TEXT,
        license_url TEXT,
        source TEXT,
        source_url TEXT,
        is_favorite INTEGER NOT NULL DEFAULT 0,
        imported_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS catalog_favorites (
        catalog_id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS catalog_cache (
        id TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        synced_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS collections (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        color TEXT NOT NULL DEFAULT '#C8553D',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS collection_items (
        collection_id TEXT NOT NULL,
        font_ref_type TEXT NOT NULL,
        font_ref_id TEXT NOT NULL,
        added_at TEXT NOT NULL,
        PRIMARY KEY (collection_id, font_ref_type, font_ref_id),
        FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS installed_fonts (
        id TEXT PRIMARY KEY,
        library_font_id TEXT NOT NULL UNIQUE,
        font_name TEXT NOT NULL,
        installed_path TEXT NOT NULL,
        registry_name TEXT,
        platform TEXT NOT NULL,
        managed_by_fontfoundry INTEGER NOT NULL DEFAULT 1,
        installed_at TEXT NOT NULL,
        FOREIGN KEY (library_font_id) REFERENCES library_fonts(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL
      );
    `);
  }

  /** Atomic write to disk via temp file + rename so crashes never corrupt the DB. */
  persist(): void {
    if (this.closed) return;
    const data = this.db.export();
    const tmpPath = `${this.dbPath}.tmp`;
    fs.writeFileSync(tmpPath, Buffer.from(data));
    fs.renameSync(tmpPath, this.dbPath);
  }

  close(): void {
    if (this.closed) return;
    this.persist();
    this.db.close();
    this.closed = true;
  }

  private queryAll(sql: string, params: (string | number | null)[] = []): Array<Record<string, unknown>> {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      const rows: Array<Record<string, unknown>> = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  private queryOne(sql: string, params: (string | number | null)[] = []): Record<string, unknown> | null {
    const rows = this.queryAll(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  private mapInstalledRecord(row: Record<string, unknown>): InstalledFontRecord {
    return {
      id: String(row.id),
      libraryFontId: String(row.library_font_id),
      fontName: String(row.font_name),
      installedPath: String(row.installed_path),
      registryName: row.registry_name ? String(row.registry_name) : null,
      platform: String(row.platform),
      managedByFontFoundry: Boolean(row.managed_by_fontfoundry),
      installedAt: String(row.installed_at),
    };
  }

  private mapLibraryFont(row: Record<string, unknown>, installed: InstalledFontRecord | null): LibraryFont {
    let subsets: string[] = [];
    try {
      const parsed = JSON.parse(String(row.subsets_json ?? '[]'));
      if (Array.isArray(parsed)) subsets = parsed.map(String);
    } catch {
      subsets = [];
    }
    return {
      id: String(row.id),
      sha256: String(row.sha256),
      fileName: String(row.file_name),
      storedPath: String(row.stored_path),
      format: String(row.format) as FontFormat,
      fileSize: Number(row.file_size),
      installable: Boolean(row.installable),
      family: String(row.family),
      name: String(row.name),
      subfamily: row.subfamily ? String(row.subfamily) : null,
      category: row.category ? (String(row.category) as FontCategory) : null,
      designer: row.designer ? String(row.designer) : null,
      foundry: row.foundry ? String(row.foundry) : null,
      weight: typeof row.weight === 'number' ? row.weight : row.weight ? Number(row.weight) : null,
      style: (row.style === 'italic' ? 'italic' : 'normal') as FontStyle,
      subsets,
      glyphCount: typeof row.glyph_count === 'number' ? row.glyph_count : row.glyph_count ? Number(row.glyph_count) : null,
      version: row.version ? String(row.version) : null,
      license: row.license ? String(row.license) : null,
      licenseUrl: row.license_url ? String(row.license_url) : null,
      source: row.source ? String(row.source) : null,
      sourceUrl: row.source_url ? String(row.source_url) : null,
      isFavorite: Boolean(row.is_favorite),
      importedAt: String(row.imported_at),
      installedRecord: installed,
    };
  }

  // ---- Library Fonts ----

  findLibraryFontBySha256(sha256: string): LibraryFont | null {
    const row = this.queryOne(`SELECT * FROM library_fonts WHERE sha256 = ?`, [sha256]);
    if (!row) return null;
    const installed = this.getInstalledByLibraryFontId(String(row.id));
    return this.mapLibraryFont(row, installed);
  }

  getLibraryFontById(id: string): LibraryFont | null {
    const row = this.queryOne(`SELECT * FROM library_fonts WHERE id = ?`, [id]);
    if (!row) return null;
    const installed = this.getInstalledByLibraryFontId(id);
    return this.mapLibraryFont(row, installed);
  }

  getAllLibraryFonts(): LibraryFont[] {
    const installedMap = new Map<string, InstalledFontRecord>();
    for (const rec of this.getAllInstalledFonts()) {
      installedMap.set(rec.libraryFontId, rec);
    }
    const rows = this.queryAll(`SELECT * FROM library_fonts ORDER BY imported_at DESC`);
    return rows.map((row) => this.mapLibraryFont(row, installedMap.get(String(row.id)) ?? null));
  }

  insertLibraryFont(input: InsertLibraryFontInput): LibraryFont {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.run(
      `INSERT INTO library_fonts (
        id, sha256, file_name, stored_path, format, file_size, installable,
        family, name, subfamily, category, designer, foundry, weight, style,
        subsets_json, glyph_count, version, license, license_url, source, source_url,
        is_favorite, imported_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [
        id,
        input.sha256,
        input.fileName,
        input.storedPath,
        input.format,
        input.fileSize,
        input.installable ? 1 : 0,
        input.family,
        input.name,
        input.subfamily,
        input.category,
        input.designer,
        input.foundry,
        input.weight,
        input.style,
        JSON.stringify(input.subsets),
        input.glyphCount,
        input.version,
        input.license,
        input.licenseUrl,
        input.source,
        input.sourceUrl,
        now,
      ]
    );
    this.persist();
    return this.getLibraryFontById(id)!;
  }

  toggleLibraryFavorite(id: string): LibraryFont | null {
    const existing = this.queryOne(`SELECT is_favorite FROM library_fonts WHERE id = ?`, [id]);
    if (!existing) return null;
    const next = existing.is_favorite ? 0 : 1;
    this.db.run(`UPDATE library_fonts SET is_favorite = ? WHERE id = ?`, [next, id]);
    this.persist();
    return this.getLibraryFontById(id);
  }

  updateLibraryCategory(id: string, category: FontCategory | null): LibraryFont | null {
    const existing = this.queryOne(`SELECT id FROM library_fonts WHERE id = ?`, [id]);
    if (!existing) return null;
    this.db.run(`UPDATE library_fonts SET category = ? WHERE id = ?`, [category, id]);
    this.persist();
    return this.getLibraryFontById(id);
  }

  deleteLibraryFont(id: string): boolean {
    const existing = this.queryOne(`SELECT id FROM library_fonts WHERE id = ?`, [id]);
    if (!existing) return false;
    this.db.run(`DELETE FROM collection_items WHERE font_ref_type = 'library' AND font_ref_id = ?`, [id]);
    this.db.run(`DELETE FROM installed_fonts WHERE library_font_id = ?`, [id]);
    this.db.run(`DELETE FROM library_fonts WHERE id = ?`, [id]);
    this.persist();
    return true;
  }

  // ---- Installed Fonts ----

  getAllInstalledFonts(): InstalledFontRecord[] {
    const rows = this.queryAll(`SELECT * FROM installed_fonts ORDER BY installed_at DESC`);
    return rows.map((r) => this.mapInstalledRecord(r));
  }

  getInstalledByLibraryFontId(libraryFontId: string): InstalledFontRecord | null {
    const row = this.queryOne(`SELECT * FROM installed_fonts WHERE library_font_id = ?`, [libraryFontId]);
    return row ? this.mapInstalledRecord(row) : null;
  }

  recordInstalledFont(input: {
    libraryFontId: string;
    fontName: string;
    installedPath: string;
    registryName: string | null;
    platform: string;
    managedByFontFoundry?: boolean;
  }): InstalledFontRecord {
    const existing = this.getInstalledByLibraryFontId(input.libraryFontId);
    const id = existing?.id ?? crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.run(
      `INSERT OR REPLACE INTO installed_fonts (
        id, library_font_id, font_name, installed_path, registry_name, platform, managed_by_fontfoundry, installed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.libraryFontId,
        input.fontName,
        input.installedPath,
        input.registryName,
        input.platform,
        input.managedByFontFoundry === false ? 0 : 1,
        now,
      ]
    );
    this.persist();
    return this.getInstalledByLibraryFontId(input.libraryFontId)!;
  }

  deleteInstalledRecord(libraryFontId: string): boolean {
    const existing = this.getInstalledByLibraryFontId(libraryFontId);
    if (!existing) return false;
    this.db.run(`DELETE FROM installed_fonts WHERE library_font_id = ?`, [libraryFontId]);
    this.persist();
    return true;
  }

  // ---- Catalog Favorites & Cache ----

  getCatalogFavorites(): string[] {
    const rows = this.queryAll(`SELECT catalog_id FROM catalog_favorites ORDER BY created_at DESC`);
    return rows.map((r) => String(r.catalog_id));
  }

  toggleCatalogFavorite(catalogId: string): string[] {
    const existing = this.queryOne(`SELECT catalog_id FROM catalog_favorites WHERE catalog_id = ?`, [catalogId]);
    if (existing) {
      this.db.run(`DELETE FROM catalog_favorites WHERE catalog_id = ?`, [catalogId]);
    } else {
      this.db.run(`INSERT INTO catalog_favorites (catalog_id, created_at) VALUES (?, ?)`, [
        catalogId,
        new Date().toISOString(),
      ]);
    }
    this.persist();
    return this.getCatalogFavorites();
  }

  saveSyncedCatalog(fonts: CatalogFont[]): string {
    const syncedAt = new Date().toISOString();
    this.db.run(`INSERT OR REPLACE INTO catalog_cache (id, payload_json, synced_at) VALUES ('fontsource', ?, ?)`, [
      JSON.stringify(fonts),
      syncedAt,
    ]);
    this.persist();
    return syncedAt;
  }

  getSyncedCatalog(): { fonts: CatalogFont[]; syncedAt: string | null } {
    const row = this.queryOne(`SELECT payload_json, synced_at FROM catalog_cache WHERE id = 'fontsource'`);
    if (!row) return { fonts: [], syncedAt: null };
    try {
      const parsed = JSON.parse(String(row.payload_json));
      return { fonts: Array.isArray(parsed) ? parsed : [], syncedAt: String(row.synced_at) };
    } catch {
      return { fonts: [], syncedAt: null };
    }
  }

  // ---- Collections ----

  getAllCollections(): Collection[] {
    const colRows = this.queryAll(`SELECT * FROM collections ORDER BY updated_at DESC`);
    const itemRows = this.queryAll(`SELECT * FROM collection_items ORDER BY added_at DESC`);
    const itemsByCol = new Map<string, CollectionItem[]>();
    for (const r of itemRows) {
      const cid = String(r.collection_id);
      const list = itemsByCol.get(cid) ?? [];
      list.push({
        collectionId: cid,
        fontRefType: (r.font_ref_type === 'library' ? 'library' : 'catalog') as FontRefType,
        fontRefId: String(r.font_ref_id),
        addedAt: String(r.added_at),
      });
      itemsByCol.set(cid, list);
    }
    return colRows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      description: String(r.description ?? ''),
      color: String(r.color ?? '#C8553D'),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
      items: itemsByCol.get(String(r.id)) ?? [],
    }));
  }

  getCollectionById(id: string): Collection | null {
    const row = this.queryOne(`SELECT * FROM collections WHERE id = ?`, [id]);
    if (!row) return null;
    const itemRows = this.queryAll(`SELECT * FROM collection_items WHERE collection_id = ? ORDER BY added_at DESC`, [id]);
    return {
      id: String(row.id),
      name: String(row.name),
      description: String(row.description ?? ''),
      color: String(row.color ?? '#C8553D'),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      items: itemRows.map((r) => ({
        collectionId: String(r.collection_id),
        fontRefType: (r.font_ref_type === 'library' ? 'library' : 'catalog') as FontRefType,
        fontRefId: String(r.font_ref_id),
        addedAt: String(r.added_at),
      })),
    };
  }

  createCollection(input: { name: string; description?: string; color?: string }): Collection {
    const name = input.name.trim();
    if (!name) throw new Error('Collection name cannot be empty.');
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db.run(
      `INSERT INTO collections (id, name, description, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, name, (input.description ?? '').trim(), input.color ?? '#C8553D', now, now]
    );
    this.persist();
    return this.getCollectionById(id)!;
  }

  updateCollection(id: string, input: { name?: string; description?: string; color?: string }): Collection | null {
    const existing = this.getCollectionById(id);
    if (!existing) return null;
    const name = input.name !== undefined ? input.name.trim() : existing.name;
    if (!name) throw new Error('Collection name cannot be empty.');
    const description = input.description !== undefined ? input.description.trim() : existing.description;
    const color = input.color !== undefined ? input.color : existing.color;
    this.db.run(`UPDATE collections SET name = ?, description = ?, color = ?, updated_at = ? WHERE id = ?`, [
      name,
      description,
      color,
      new Date().toISOString(),
      id,
    ]);
    this.persist();
    return this.getCollectionById(id);
  }

  deleteCollection(id: string): boolean {
    const existing = this.queryOne(`SELECT id FROM collections WHERE id = ?`, [id]);
    if (!existing) return false;
    this.db.run(`DELETE FROM collection_items WHERE collection_id = ?`, [id]);
    this.db.run(`DELETE FROM collections WHERE id = ?`, [id]);
    this.persist();
    return true;
  }

  addFontToCollection(collectionId: string, fontRefType: FontRefType, fontRefId: string): Collection | null {
    const existing = this.getCollectionById(collectionId);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db.run(
      `INSERT OR IGNORE INTO collection_items (collection_id, font_ref_type, font_ref_id, added_at) VALUES (?, ?, ?, ?)`,
      [collectionId, fontRefType, fontRefId, now]
    );
    this.db.run(`UPDATE collections SET updated_at = ? WHERE id = ?`, [now, collectionId]);
    this.persist();
    return this.getCollectionById(collectionId);
  }

  removeFontFromCollection(collectionId: string, fontRefType: FontRefType, fontRefId: string): Collection | null {
    const existing = this.getCollectionById(collectionId);
    if (!existing) return null;
    this.db.run(
      `DELETE FROM collection_items WHERE collection_id = ? AND font_ref_type = ? AND font_ref_id = ?`,
      [collectionId, fontRefType, fontRefId]
    );
    this.db.run(`UPDATE collections SET updated_at = ? WHERE id = ?`, [new Date().toISOString(), collectionId]);
    this.persist();
    return this.getCollectionById(collectionId);
  }

  // ---- Settings & Backup ----

  getSettings(): AppSettings {
    const rows = this.queryAll(`SELECT key, value_json FROM settings`);
    const result: AppSettings = { ...DEFAULT_SETTINGS };
    for (const r of rows) {
      const key = String(r.key) as keyof AppSettings;
      try {
        const val = JSON.parse(String(r.value_json));
        if (key in result) {
          (result as unknown as Record<string, unknown>)[key] = val;
        }
      } catch {
        // Ignore malformed setting value
      }
    }
    return result;
  }

  updateSettings(partial: Partial<AppSettings>): AppSettings {
    const stmtKeys = Object.keys(partial) as Array<keyof AppSettings>;
    for (const key of stmtKeys) {
      if (key in DEFAULT_SETTINGS && partial[key] !== undefined) {
        this.db.run(`INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)`, [
          key,
          JSON.stringify(partial[key]),
        ]);
      }
    }
    this.persist();
    return this.getSettings();
  }

  exportBackup(): BackupPayload {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      catalogFavorites: this.getCatalogFavorites(),
      collections: this.getAllCollections().map((c) => ({
        name: c.name,
        description: c.description,
        color: c.color,
        items: c.items.map((i) => ({ fontRefType: i.fontRefType, fontRefId: i.fontRefId })),
      })),
      settings: this.getSettings(),
    };
  }

  importBackup(payload: BackupPayload): { collectionsAdded: number } {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid backup file format.');
    }
    if (Array.isArray(payload.catalogFavorites)) {
      const now = new Date().toISOString();
      for (const cid of payload.catalogFavorites) {
        if (typeof cid === 'string' && cid.trim()) {
          this.db.run(`INSERT OR IGNORE INTO catalog_favorites (catalog_id, created_at) VALUES (?, ?)`, [cid, now]);
        }
      }
    }
    let collectionsAdded = 0;
    if (Array.isArray(payload.collections)) {
      const existingNames = new Set(this.getAllCollections().map((c) => c.name.toLowerCase()));
      for (const col of payload.collections) {
        if (!col || typeof col.name !== 'string' || !col.name.trim()) continue;
        if (existingNames.has(col.name.trim().toLowerCase())) continue;
        const created = this.createCollection({
          name: col.name,
          description: typeof col.description === 'string' ? col.description : '',
          color: typeof col.color === 'string' ? col.color : '#C8553D',
        });
        collectionsAdded++;
        if (Array.isArray(col.items)) {
          for (const item of col.items) {
            if (
              item &&
              (item.fontRefType === 'catalog' || item.fontRefType === 'library') &&
              typeof item.fontRefId === 'string'
            ) {
              this.addFontToCollection(created.id, item.fontRefType, item.fontRefId);
            }
          }
        }
      }
    }
    if (payload.settings && typeof payload.settings === 'object') {
      this.updateSettings(payload.settings);
    }
    this.persist();
    return { collectionsAdded };
  }
}
