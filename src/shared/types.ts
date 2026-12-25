export type FontCategory = 'sans-serif' | 'serif' | 'display' | 'monospace' | 'handwriting';

export type FontFormat = 'ttf' | 'otf' | 'woff' | 'woff2';

export type FontStyle = 'normal' | 'italic';

export type ThemeMode = 'light' | 'dark' | 'system';

export type NavSection =
  | 'discover'
  | 'studio'
  | 'compare'
  | 'library'
  | 'collections'
  | 'installed'
  | 'settings';

export type FontRefType = 'catalog' | 'library';

export interface FontRef {
  type: FontRefType;
  id: string;
}

export interface CatalogFont {
  id: string;
  name: string;
  family: string;
  category: FontCategory;
  tags: string[];
  designer: string | null;
  foundry: string | null;
  weights: number[];
  styles: FontStyle[];
  subsets: string[];
  license: string;
  licenseUrl: string;
  source: string;
  sourceUrl: string;
  googleFontsFamily: string;
  isVariable: boolean;
  description: string | null;
}

export interface LibraryFont {
  id: string;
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
  isFavorite: boolean;
  importedAt: string;
  installedRecord: InstalledFontRecord | null;
}

export interface InstalledFontRecord {
  id: string;
  libraryFontId: string;
  fontName: string;
  installedPath: string;
  registryName: string | null;
  platform: 'win32' | 'darwin' | 'linux' | string;
  managedByFontFoundry: boolean;
  installedAt: string;
}

export interface SystemFontInfo {
  fileName: string;
  displayName: string;
  format: string;
  location: string;
  scope: 'user' | 'system';
  managedByFontFoundry: boolean;
}

export interface CollectionItem {
  collectionId: string;
  fontRefType: FontRefType;
  fontRefId: string;
  addedAt: string;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  updatedAt: string;
  items: CollectionItem[];
}

export interface AppSettings {
  theme: ThemeMode;
  offlineMode: boolean;
  defaultPreviewText: string;
  defaultPreviewSize: number;
  confirmBeforeInstall: boolean;
  confirmBeforeUninstall: boolean;
}

export interface ParsedFontMetadata {
  format: FontFormat;
  installable: boolean;
  sha256: string;
  fileSize: number;
  family: string;
  fullName: string;
  subfamily: string | null;
  designer: string | null;
  foundry: string | null;
  weight: number | null;
  style: FontStyle;
  subsets: string[];
  glyphCount: number | null;
  version: string | null;
  license: string | null;
  licenseUrl: string | null;
  postScriptName: string | null;
}

export interface ImportFailure {
  fileName: string;
  reason: string;
}

export interface ImportResult {
  imported: LibraryFont[];
  duplicates: Array<{ fileName: string; existingName: string }>;
  failed: ImportFailure[];
}

export interface InstallResult {
  ok: boolean;
  record?: InstalledFontRecord;
  error?: string;
}

export interface UninstallResult {
  ok: boolean;
  error?: string;
}

export interface DataPathsInfo {
  platform: string;
  dataDir: string;
  databasePath: string;
  libraryDir: string;
  userFontInstallDir: string;
}

export interface SystemScanResult {
  fonts: SystemFontInfo[];
  reconciledRemovedIds: string[];
  userFontInstallDir: string;
}

export interface CatalogSyncResult {
  ok: boolean;
  syncedCount: number;
  syncedAt: string | null;
  error?: string;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  catalogFavorites: string[];
  collections: Array<{
    name: string;
    description: string;
    color: string;
    items: Array<{ fontRefType: FontRefType; fontRefId: string }>;
  }>;
  settings: Partial<AppSettings>;
}

export interface AppStateBootstrap {
  libraryFonts: LibraryFont[];
  catalogFavorites: string[];
  syncedCatalog: CatalogFont[];
  syncedCatalogAt: string | null;
  collections: Collection[];
  installedFonts: InstalledFontRecord[];
  settings: AppSettings;
  paths: DataPathsInfo;
  appVersion: string;
}

export interface FontFoundryAPI {
  bootstrap: () => Promise<AppStateBootstrap>;

  // Catalog
  syncCatalog: () => Promise<CatalogSyncResult>;
  toggleCatalogFavorite: (catalogId: string) => Promise<string[]>;
  downloadCatalogFont: (catalogFont: CatalogFont) => Promise<{
    ok: boolean;
    font?: LibraryFont;
    duplicate?: boolean;
    error?: string;
  }>;

  // Library
  importFontsDialog: () => Promise<ImportResult | null>;
  importFolderDialog: () => Promise<ImportResult | null>;
  importFontPaths: (filePaths: string[]) => Promise<ImportResult>;
  getLibraryFonts: () => Promise<LibraryFont[]>;
  toggleLibraryFavorite: (libraryFontId: string) => Promise<LibraryFont | null>;
  updateLibraryCategory: (libraryFontId: string, category: FontCategory | null) => Promise<LibraryFont | null>;
  removeLibraryFont: (libraryFontId: string) => Promise<{ ok: boolean; error?: string }>;
  getFontBinary: (libraryFontId: string) => Promise<{ data: Uint8Array; format: FontFormat } | null>;

  // Native installation
  installFont: (libraryFontId: string) => Promise<InstallResult>;
  uninstallFont: (libraryFontId: string) => Promise<UninstallResult>;
  scanSystemFonts: () => Promise<SystemScanResult>;
  getInstalledFonts: () => Promise<InstalledFontRecord[]>;

  // Collections
  getCollections: () => Promise<Collection[]>;
  createCollection: (input: { name: string; description?: string; color?: string }) => Promise<Collection>;
  updateCollection: (
    id: string,
    input: { name?: string; description?: string; color?: string }
  ) => Promise<Collection | null>;
  deleteCollection: (id: string) => Promise<boolean>;
  addFontToCollection: (collectionId: string, fontRefType: FontRefType, fontRefId: string) => Promise<Collection | null>;
  removeFontFromCollection: (collectionId: string, fontRefType: FontRefType, fontRefId: string) => Promise<Collection | null>;

  // Settings & backup
  updateSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
  exportBackupDialog: () => Promise<{ ok: boolean; canceled?: boolean; error?: string }>;
  importBackupDialog: () => Promise<{ ok: boolean; canceled?: boolean; collectionsAdded?: number; error?: string }>;

  // Safe shell helpers
  openExternalUrl: (url: string) => Promise<boolean>;
  revealDirectory: (target: 'data' | 'library' | 'fonts') => Promise<boolean>;
  getPathForFile: (file: File) => string;
}

declare global {
  interface Window {
    fontFoundry: FontFoundryAPI;
  }
}
