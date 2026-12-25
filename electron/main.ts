import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { AppSettings, BackupPayload, CatalogFont, FontCategory, FontRefType } from '../src/shared/types';
import { FontDatabase } from './services/database';
import { FontInstaller } from './services/fontInstaller';
import { LibraryManager } from './services/libraryManager';
import { syncFontsourceCatalog } from './services/catalogSync';

let mainWindow: BrowserWindow | null = null;
let db: FontDatabase;
let installer: FontInstaller;
let libraryManager: LibraryManager;
let dataDir: string;
let dbPath: string;
let libraryDir: string;

function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function initServices(): Promise<void> {
  // Support custom isolated data dir for automated verification/screenshots via env var
  dataDir = process.env.FONTFOUNDRY_USER_DATA
    ? path.resolve(process.env.FONTFOUNDRY_USER_DATA)
    : app.getPath('userData');
  fs.mkdirSync(dataDir, { recursive: true });
  dbPath = path.join(dataDir, 'fontfoundry.sqlite');
  libraryDir = path.join(dataDir, 'library-fonts');

  db = await FontDatabase.open(dbPath);
  installer = new FontInstaller(db);
  libraryManager = new LibraryManager(db, libraryDir);
}

function registerIpcHandlers(): void {
  ipcMain.handle('ff:bootstrap', () => {
    const synced = db.getSyncedCatalog();
    return {
      libraryFonts: db.getAllLibraryFonts(),
      catalogFavorites: db.getCatalogFavorites(),
      syncedCatalog: synced.fonts,
      syncedCatalogAt: synced.syncedAt,
      collections: db.getAllCollections(),
      installedFonts: db.getAllInstalledFonts(),
      settings: db.getSettings(),
      paths: {
        platform: process.platform,
        dataDir,
        databasePath: dbPath,
        libraryDir,
        userFontInstallDir: installer.getUserInstallDir(),
      },
      appVersion: app.getVersion(),
    };
  });

  // Catalog
  ipcMain.handle('ff:syncCatalog', async () => syncFontsourceCatalog(db));

  ipcMain.handle('ff:toggleCatalogFavorite', (_evt, catalogId: string) => {
    return db.toggleCatalogFavorite(String(catalogId));
  });

  ipcMain.handle('ff:downloadCatalogFont', async (_evt, catalogFont: CatalogFont) => {
    return libraryManager.downloadCatalogFont(catalogFont);
  });

  // Library
  ipcMain.handle('ff:importFontsDialog', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Font Files',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Font Files', extensions: ['ttf', 'otf', 'woff', 'woff2'] },
        { name: 'Desktop Installable (TTF, OTF)', extensions: ['ttf', 'otf'] },
        { name: 'Web Fonts (WOFF, WOFF2)', extensions: ['woff', 'woff2'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    return libraryManager.importFiles(res.filePaths);
  });

  ipcMain.handle('ff:importFolderDialog', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Fonts from Folder',
      properties: ['openDirectory'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    return libraryManager.importFiles(res.filePaths);
  });

  ipcMain.handle('ff:importFontPaths', async (_evt, filePaths: string[]) => {
    if (!Array.isArray(filePaths)) {
      return { imported: [], duplicates: [], failed: [] };
    }
    return libraryManager.importFiles(filePaths.filter((p) => typeof p === 'string'));
  });

  ipcMain.handle('ff:getLibraryFonts', () => db.getAllLibraryFonts());

  ipcMain.handle('ff:toggleLibraryFavorite', (_evt, id: string) => {
    return db.toggleLibraryFavorite(String(id));
  });

  ipcMain.handle('ff:updateLibraryCategory', (_evt, id: string, category: FontCategory | null) => {
    return db.updateLibraryCategory(String(id), category);
  });

  ipcMain.handle('ff:removeLibraryFont', (_evt, id: string) => {
    return libraryManager.removeFont(String(id));
  });

  ipcMain.handle('ff:getFontBinary', (_evt, id: string) => {
    return libraryManager.getFontBinary(String(id));
  });

  // Native installation
  ipcMain.handle('ff:installFont', async (_evt, libraryFontId: string) => {
    return installer.install(String(libraryFontId));
  });

  ipcMain.handle('ff:uninstallFont', async (_evt, libraryFontId: string) => {
    return installer.uninstall(String(libraryFontId));
  });

  ipcMain.handle('ff:scanSystemFonts', () => {
    return installer.scanSystemFonts();
  });

  ipcMain.handle('ff:getInstalledFonts', () => {
    installer.reconcileInstalledRecords();
    return db.getAllInstalledFonts();
  });

  // Collections
  ipcMain.handle('ff:getCollections', () => db.getAllCollections());

  ipcMain.handle(
    'ff:createCollection',
    (_evt, input: { name: string; description?: string; color?: string }) => {
      return db.createCollection(input);
    }
  );

  ipcMain.handle(
    'ff:updateCollection',
    (_evt, id: string, input: { name?: string; description?: string; color?: string }) => {
      return db.updateCollection(String(id), input);
    }
  );

  ipcMain.handle('ff:deleteCollection', (_evt, id: string) => {
    return db.deleteCollection(String(id));
  });

  ipcMain.handle(
    'ff:addFontToCollection',
    (_evt, collectionId: string, fontRefType: FontRefType, fontRefId: string) => {
      return db.addFontToCollection(String(collectionId), fontRefType, String(fontRefId));
    }
  );

  ipcMain.handle(
    'ff:removeFontFromCollection',
    (_evt, collectionId: string, fontRefType: FontRefType, fontRefId: string) => {
      return db.removeFontFromCollection(String(collectionId), fontRefType, String(fontRefId));
    }
  );

  // Settings & backup
  ipcMain.handle('ff:updateSettings', (_evt, partial: Partial<AppSettings>) => {
    return db.updateSettings(partial);
  });

  ipcMain.handle('ff:exportBackupDialog', async () => {
    if (!mainWindow) return { ok: false, error: 'Window unavailable.' };
    const res = await dialog.showSaveDialog(mainWindow, {
      title: 'Export FontFoundry Collections & Settings',
      defaultPath: 'fontfoundry-backup.json',
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    });
    if (res.canceled || !res.filePath) return { ok: false, canceled: true };
    try {
      const payload = db.exportBackup();
      fs.writeFileSync(res.filePath, JSON.stringify(payload, null, 2), 'utf8');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Export failed.' };
    }
  });

  ipcMain.handle('ff:importBackupDialog', async () => {
    if (!mainWindow) return { ok: false, error: 'Window unavailable.' };
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Import FontFoundry Backup',
      properties: ['openFile'],
      filters: [{ name: 'JSON Backup', extensions: ['json'] }],
    });
    if (res.canceled || res.filePaths.length === 0) return { ok: false, canceled: true };
    try {
      const raw = fs.readFileSync(res.filePaths[0], 'utf8');
      const payload = JSON.parse(raw) as BackupPayload;
      const result = db.importBackup(payload);
      return { ok: true, collectionsAdded: result.collectionsAdded };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Invalid backup file.' };
    }
  });

  // Safe shell helpers
  ipcMain.handle('ff:openExternalUrl', async (_evt, url: string) => {
    if (typeof url === 'string' && isSafeHttpsUrl(url)) {
      await shell.openExternal(url);
      return true;
    }
    return false;
  });

  ipcMain.handle('ff:revealDirectory', async (_evt, target: 'data' | 'library' | 'fonts') => {
    const dirMap: Record<'data' | 'library' | 'fonts', string> = {
      data: dataDir,
      library: libraryDir,
      fonts: installer.getUserInstallDir(),
    };
    const dir = dirMap[target];
    if (!dir) return false;
    fs.mkdirSync(dir, { recursive: true });
    const err = await shell.openPath(dir);
    return err === '';
  });
}

function createWindow(): void {
  const iconPath = path.join(
    __dirname,
    '..',
    '..',
    'build',
    process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  );

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 880,
    minWidth: 1020,
    minHeight: 680,
    title: 'FontFoundry',
    backgroundColor: '#F7F6F3',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Block untrusted navigation and popups
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeHttpsUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const isLocalFile = url.startsWith('file://');
    const isDevServer =
      Boolean(process.env.VITE_DEV_SERVER_URL) &&
      url.startsWith(process.env.VITE_DEV_SERVER_URL!);
    if (!isLocalFile && !isDevServer) {
      event.preventDefault();
      if (isSafeHttpsUrl(url)) {
        void shell.openExternal(url);
      }
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  await initServices();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  db?.close();
});
