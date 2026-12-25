import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FontDatabase } from '../electron/services/database';
import { FontInstaller, getUserFontInstallDir } from '../electron/services/fontInstaller';

const tempDirs: string[] = [];

function setupTemp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fontfoundry-inst-test-'));
  tempDirs.push(dir);
  return {
    dir,
    dbPath: path.join(dir, 'db.sqlite'),
    fakeHome: path.join(dir, 'home'),
    fakeLocalAppData: path.join(dir, 'home', 'AppData', 'Local'),
    sourceFont: path.join(dir, 'TestFont-Regular.ttf'),
    sourceWoff2: path.join(dir, 'TestFont-Regular.woff2'),
  };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('FontInstaller safety guardrails', () => {
  it('computes strictly user-scoped install directories for all 3 platforms', () => {
    expect(
      getUserFontInstallDir({
        platform: 'win32',
        homeDir: 'C:\\Users\\alice',
        localAppData: 'C:\\Users\\alice\\AppData\\Local',
      })
    ).toBe('C:\\Users\\alice\\AppData\\Local\\Microsoft\\Windows\\Fonts');

    expect(
      getUserFontInstallDir({
        platform: 'darwin',
        homeDir: '/Users/alice',
      })
    ).toBe('/Users/alice/Library/Fonts/FontFoundry');

    expect(
      getUserFontInstallDir({
        platform: 'linux',
        homeDir: '/home/alice',
      })
    ).toBe('/home/alice/.local/share/fonts/FontFoundry');
  });

  it('rejects installing web-only WOFF2 fonts', async () => {
    const t = setupTemp();
    fs.writeFileSync(t.sourceWoff2, Buffer.from('wOF2dummy'));
    const db = await FontDatabase.open(t.dbPath);
    const font = db.insertLibraryFont({
      sha256: 'c'.repeat(64),
      fileName: 'TestFont-Regular.woff2',
      storedPath: t.sourceWoff2,
      format: 'woff2',
      fileSize: 9,
      installable: false,
      family: 'TestFont',
      name: 'TestFont Regular',
      subfamily: 'Regular',
      category: 'sans-serif',
      designer: null,
      foundry: null,
      weight: 400,
      style: 'normal',
      subsets: ['latin'],
      glyphCount: null,
      version: null,
      license: 'OFL-1.1',
      licenseUrl: null,
      source: 'Local Import',
      sourceUrl: null,
    });

    const installer = new FontInstaller(db);
    const res = await installer.install(font.id);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/web preview/i);
    db.close();
  });

  it('refuses to overwrite an existing unmanaged font file in user fonts directory', async () => {
    const t = setupTemp();
    fs.writeFileSync(t.sourceFont, Buffer.from('ttfdata'));
    const userFontsDir = path.join(t.fakeHome, '.local', 'share', 'fonts', 'FontFoundry');
    fs.mkdirSync(userFontsDir, { recursive: true });
    fs.writeFileSync(path.join(userFontsDir, 'TestFont-Regular.ttf'), Buffer.from('existing'));

    const db = await FontDatabase.open(t.dbPath);
    const font = db.insertLibraryFont({
      sha256: 'd'.repeat(64),
      fileName: 'TestFont-Regular.ttf',
      storedPath: t.sourceFont,
      format: 'ttf',
      fileSize: 7,
      installable: true,
      family: 'TestFont',
      name: 'TestFont Regular',
      subfamily: 'Regular',
      category: null,
      designer: null,
      foundry: null,
      weight: 400,
      style: 'normal',
      subsets: [],
      glyphCount: null,
      version: null,
      license: null,
      licenseUrl: null,
      source: 'Local Import',
      sourceUrl: null,
    });

    const installer = new FontInstaller(db, {
      platform: 'linux',
      homeDir: t.fakeHome,
      runCommand: vi.fn().mockResolvedValue({ stdout: '', stderr: '' }),
    });
    const res = await installer.install(font.id);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/refusing to overwrite/i);
    db.close();
  });

  it('installs, tracks, uninstalls cleanly on Linux mock and refuses uninstalling unmanaged fonts', async () => {
    const t = setupTemp();
    fs.writeFileSync(t.sourceFont, Buffer.from('ttfdata'));
    const runCommand = vi.fn().mockResolvedValue({ stdout: '', stderr: '' });
    const db = await FontDatabase.open(t.dbPath);
    const font = db.insertLibraryFont({
      sha256: 'e'.repeat(64),
      fileName: 'TestFont-Regular.ttf',
      storedPath: t.sourceFont,
      format: 'ttf',
      fileSize: 7,
      installable: true,
      family: 'TestFont',
      name: 'TestFont Regular',
      subfamily: 'Regular',
      category: null,
      designer: null,
      foundry: null,
      weight: 400,
      style: 'normal',
      subsets: [],
      glyphCount: null,
      version: null,
      license: 'OFL-1.1',
      licenseUrl: null,
      source: 'Local Import',
      sourceUrl: null,
    });

    const installer = new FontInstaller(db, {
      platform: 'linux',
      homeDir: t.fakeHome,
      runCommand,
    });

    const installRes = await installer.install(font.id);
    expect(installRes.ok).toBe(true);
    expect(fs.existsSync(installRes.record!.installedPath)).toBe(true);
    expect(runCommand).toHaveBeenCalledWith('fc-cache', expect.any(Array));

    // Uninstall should remove the file and DB record
    const uninstallRes = await installer.uninstall(font.id);
    expect(uninstallRes.ok).toBe(true);
    expect(fs.existsSync(installRes.record!.installedPath)).toBe(false);
    expect(db.getAllInstalledFonts()).toHaveLength(0);

    // Manually mark an unmanaged record and ensure uninstall refuses
    db.recordInstalledFont({
      libraryFontId: font.id,
      fontName: font.name,
      installedPath: installRes.record!.installedPath,
      registryName: null,
      platform: 'linux',
      managedByFontFoundry: false,
    });
    const blockedRes = await installer.uninstall(font.id);
    expect(blockedRes.ok).toBe(false);
    expect(blockedRes.error).toMatch(/safety check/i);

    db.close();
  });

  it('reconciles missing font files when deleted outside FontFoundry', async () => {
    const t = setupTemp();
    const db = await FontDatabase.open(t.dbPath);
    const font = db.insertLibraryFont({
      sha256: 'f'.repeat(64),
      fileName: 'Gone.ttf',
      storedPath: t.sourceFont,
      format: 'ttf',
      fileSize: 10,
      installable: true,
      family: 'Gone',
      name: 'Gone Regular',
      subfamily: null,
      category: null,
      designer: null,
      foundry: null,
      weight: 400,
      style: 'normal',
      subsets: [],
      glyphCount: null,
      version: null,
      license: null,
      licenseUrl: null,
      source: 'Local Import',
      sourceUrl: null,
    });
    db.recordInstalledFont({
      libraryFontId: font.id,
      fontName: font.name,
      installedPath: path.join(t.fakeHome, '.local', 'share', 'fonts', 'FontFoundry', 'Gone.ttf'),
      registryName: null,
      platform: 'linux',
      managedByFontFoundry: true,
    });

    const installer = new FontInstaller(db, { platform: 'linux', homeDir: t.fakeHome });
    const removed = installer.reconcileInstalledRecords();
    expect(removed).toEqual([font.id]);
    expect(db.getAllInstalledFonts()).toHaveLength(0);
    db.close();
  });
});
