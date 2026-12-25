// Captures real screenshots of the running FontFoundry Electron desktop app.
// Run via: npx.cmd electron scripts/take-screenshots.mjs
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const wawoff2 = require('wawoff2');

const rootDir = path.resolve(__dirname, '..');
const docsShotDir = path.join(rootDir, 'docs', 'screenshots');
const siteShotDir = path.join(rootDir, 'site', 'assets', 'screenshots');
fs.mkdirSync(docsShotDir, { recursive: true });
fs.mkdirSync(siteShotDir, { recursive: true });

const tempUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-screenshots-'));
process.env.FONTFOUNDRY_USER_DATA = tempUserData;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function settle(win, extraMs = 500) {
  await sleep(extraMs);
  await win.webContents.executeJavaScript(`
    (async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    })();
  `);
  await sleep(250);
}

async function clickNav(win, label) {
  await win.webContents.executeJavaScript(`
    (() => {
      const btns = Array.from(document.querySelectorAll('nav button'));
      const target = btns.find((b) => b.textContent.includes(${JSON.stringify(label)}));
      if (target) target.click();
      return !!target;
    })();
  `);
  await settle(win, 700);
}

async function saveShot(win, filename) {
  const image = await win.webContents.capturePage();
  const png = image.toPNG();
  fs.writeFileSync(path.join(docsShotDir, filename), png);
  fs.writeFileSync(path.join(siteShotDir, filename), png);
  console.log(`Captured ${filename} (${(png.length / 1024).toFixed(1)} KB)`);
}

async function seedDatabase() {
  const { FontDatabase } = require(path.join(rootDir, 'dist-electron/electron/services/database'));
  const { LibraryManager } = require(path.join(rootDir, 'dist-electron/electron/services/libraryManager'));
  const { detectFormatFromMagicBytes } = require(path.join(rootDir, 'dist-electron/electron/services/fontParser'));

  const db = await FontDatabase.open(path.join(tempUserData, 'fontfoundry.sqlite'));
  const lib = new LibraryManager(db, path.join(tempUserData, 'library-fonts'));

  // Import real bundled open-source fonts (TTF decompressed + WOFF2 web-only)
  const interWoff2Path = path.join(rootDir, 'node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2');
  const interWoff2 = fs.readFileSync(interWoff2Path);
  const interTtfRaw = await wawoff2.decompress(new Uint8Array(interWoff2));
  const interTtfBuf = Buffer.from(interTtfRaw);
  const interExt = detectFormatFromMagicBytes(interTtfBuf) === 'otf' ? 'otf' : 'ttf';
  const interImp = await lib.importBuffer(interTtfBuf, `Inter-Regular.${interExt}`, {
    category: 'sans-serif',
    designer: 'Rasmus Andersson',
    foundry: 'rsms',
    license: 'OFL-1.1',
    licenseUrl: 'https://openfontlicense.org/',
    source: 'Google Fonts',
    sourceUrl: 'https://fonts.google.com/specimen/Inter',
  });

  const frauncesWoff2Path = path.join(rootDir, 'node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff2');
  const frauncesWoff2 = fs.readFileSync(frauncesWoff2Path);
  const frauncesImp = await lib.importBuffer(frauncesWoff2, 'Fraunces-SemiBold.woff2', {
    category: 'serif',
    designer: 'Phaedra Charles, Flavia Zimbardi',
    foundry: 'Undercase Type',
    license: 'OFL-1.1',
    licenseUrl: 'https://openfontlicense.org/',
    source: 'Google Fonts',
    sourceUrl: 'https://fonts.google.com/specimen/Fraunces',
  });

  const jbWoff2Path = path.join(rootDir, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2');
  const jbWoff2 = fs.readFileSync(jbWoff2Path);
  const jbTtfRaw = await wawoff2.decompress(new Uint8Array(jbWoff2));
  const jbTtfBuf = Buffer.from(jbTtfRaw);
  const jbExt = detectFormatFromMagicBytes(jbTtfBuf) === 'otf' ? 'otf' : 'ttf';
  const jbImp = await lib.importBuffer(jbTtfBuf, `JetBrainsMono-Regular.${jbExt}`, {
    category: 'monospace',
    designer: 'Philipp Nurullin',
    foundry: 'JetBrains',
    license: 'OFL-1.1',
    licenseUrl: 'https://openfontlicense.org/',
    source: 'Google Fonts',
    sourceUrl: 'https://fonts.google.com/specimen/JetBrains+Mono',
  });

  db.toggleLibraryFavorite(interImp.font.id);
  db.toggleCatalogFavorite('fraunces');
  db.toggleCatalogFavorite('space-grotesk');
  db.toggleCatalogFavorite('jetbrains-mono');

  const uiCol = db.createCollection({
    name: 'Modern UI',
    description: 'Clean geometric and humanist typefaces for product interfaces.',
    color: '#2E5E99',
  });
  db.addFontToCollection(uiCol.id, 'catalog', 'inter');
  db.addFontToCollection(uiCol.id, 'catalog', 'plus-jakarta-sans');
  db.addFontToCollection(uiCol.id, 'catalog', 'dm-sans');
  db.addFontToCollection(uiCol.id, 'library', interImp.font.id);

  const gameCol = db.createCollection({
    name: 'Gaming Projects',
    description: 'Pixel, retro, and sci-fi display typefaces for games.',
    color: '#C8553D',
  });
  db.addFontToCollection(gameCol.id, 'catalog', 'silkscreen');
  db.addFontToCollection(gameCol.id, 'catalog', 'press-start-2p');
  db.addFontToCollection(gameCol.id, 'catalog', 'chakra-petch');

  const edCol = db.createCollection({
    name: 'Editorial',
    description: 'Expressive serifs and readable text faces.',
    color: '#2C6E49',
  });
  db.addFontToCollection(edCol.id, 'catalog', 'fraunces');
  db.addFontToCollection(edCol.id, 'catalog', 'newsreader');
  db.addFontToCollection(edCol.id, 'library', frauncesImp.font.id);
  db.addFontToCollection(edCol.id, 'library', jbImp.font.id);

  db.close();
}

app.whenReady().then(async () => {
  await seedDatabase();

  const { FontDatabase } = require(path.join(rootDir, 'dist-electron/electron/services/database'));
  const { FontInstaller } = require(path.join(rootDir, 'dist-electron/electron/services/fontInstaller'));
  const { LibraryManager } = require(path.join(rootDir, 'dist-electron/electron/services/libraryManager'));
  const { ipcMain } = require('electron');

  const db = await FontDatabase.open(path.join(tempUserData, 'fontfoundry.sqlite'));
  const installer = new FontInstaller(db);
  const libraryManager = new LibraryManager(db, path.join(tempUserData, 'library-fonts'));

  ipcMain.handle('ff:bootstrap', () => ({
    libraryFonts: db.getAllLibraryFonts(),
    catalogFavorites: db.getCatalogFavorites(),
    syncedCatalog: [],
    syncedCatalogAt: null,
    collections: db.getAllCollections(),
    installedFonts: db.getAllInstalledFonts(),
    settings: db.getSettings(),
    paths: {
      platform: process.platform,
      dataDir: tempUserData,
      databasePath: path.join(tempUserData, 'fontfoundry.sqlite'),
      libraryDir: path.join(tempUserData, 'library-fonts'),
      userFontInstallDir: installer.getUserInstallDir(),
    },
    appVersion: '1.0.0',
  }));
  ipcMain.handle('ff:getLibraryFonts', () => db.getAllLibraryFonts());
  ipcMain.handle('ff:getInstalledFonts', () => db.getAllInstalledFonts());
  ipcMain.handle('ff:scanSystemFonts', () => installer.scanSystemFonts());
  ipcMain.handle('ff:getFontBinary', (_e, id) => libraryManager.getFontBinary(id));
  ipcMain.handle('ff:updateSettings', (_e, partial) => db.updateSettings(partial));
  ipcMain.handle('ff:toggleCatalogFavorite', (_e, id) => db.toggleCatalogFavorite(id));
  ipcMain.handle('ff:toggleLibraryFavorite', (_e, id) => db.toggleLibraryFavorite(id));

  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    show: false,
    webPreferences: {
      preload: path.join(rootDir, 'dist-electron/electron/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  win.showInactive();
  await win.loadFile(path.join(rootDir, 'dist', 'index.html'));
  await win.webContents.insertCSS('* { animation: none !important; transition: none !important; }');
  await settle(win, 2600); // Allow Google Fonts stylesheets to load if online

  // 1. Discover (Light)
  await saveShot(win, 'discover-light.png');

  // 2. Discover (Dark)
  await win.webContents.executeJavaScript(`document.documentElement.dataset.theme = 'dark';`);
  await settle(win, 500);
  await saveShot(win, 'discover-dark.png');
  await win.webContents.executeJavaScript(`document.documentElement.dataset.theme = 'light';`);
  await settle(win, 400);

  // 3. Preview Studio
  await clickNav(win, 'Preview Studio');
  await settle(win, 1000);
  await saveShot(win, 'preview-studio.png');

  // 4. Compare
  await clickNav(win, 'Compare');
  await settle(win, 1200);
  await saveShot(win, 'compare.png');

  // 5. My Library + Font Detail Drawer open
  await clickNav(win, 'My Library');
  await settle(win, 900);
  await win.webContents.executeJavaScript(`
    (() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Info');
      if (btn) btn.click();
    })();
  `);
  await settle(win, 700);
  await saveShot(win, 'library-and-info.png');
  await win.webContents.executeJavaScript(`
    (() => {
      const backdrop = document.querySelector('.fixed.inset-0.z-40');
      if (backdrop) backdrop.click();
    })();
  `);
  await settle(win, 400);

  // 6. Installed Fonts
  await clickNav(win, 'Installed Fonts');
  await settle(win, 900);
  await saveShot(win, 'installed-fonts.png');

  db.close();
  fs.rmSync(tempUserData, { recursive: true, force: true });
  app.quit();
}).catch((err) => {
  console.error(err);
  process.exit(1);
});
