import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type {
  InstalledFontRecord,
  InstallResult,
  LibraryFont,
  SystemFontInfo,
  SystemScanResult,
  UninstallResult,
} from '../../src/shared/types';
import { isInstallableFormat } from '../../src/shared/fontUtils';
import type { FontDatabase } from './database';

const execFileAsync = promisify(execFile);

export interface InstallerDeps {
  platform: NodeJS.Platform;
  homeDir: string;
  localAppData?: string;
  windowsDir?: string;
  runCommand: (file: string, args: string[], env?: NodeJS.ProcessEnv) => Promise<{ stdout: string; stderr: string }>;
  fs: Pick<
    typeof fs,
    'existsSync' | 'mkdirSync' | 'copyFileSync' | 'unlinkSync' | 'readdirSync'
  >;
}

const DEFAULT_DEPS: InstallerDeps = {
  platform: process.platform,
  homeDir: os.homedir(),
  localAppData: process.env.LOCALAPPDATA,
  windowsDir: process.env.WINDIR ?? 'C:\\Windows',
  runCommand: async (file, args, env) => {
    const res = await execFileAsync(file, args, {
      env: env ? { ...process.env, ...env } : process.env,
      windowsHide: true,
      timeout: 15000,
    });
    return { stdout: String(res.stdout ?? ''), stderr: String(res.stderr ?? '') };
  },
  fs: {
    existsSync: fs.existsSync,
    mkdirSync: fs.mkdirSync,
    copyFileSync: fs.copyFileSync,
    unlinkSync: fs.unlinkSync,
    readdirSync: fs.readdirSync,
  },
};

export function getUserFontInstallDir(deps: Pick<InstallerDeps, 'platform' | 'homeDir' | 'localAppData'>): string {
  if (deps.platform === 'win32') {
    const local = deps.localAppData ?? path.win32.join(deps.homeDir, 'AppData', 'Local');
    return path.win32.join(local, 'Microsoft', 'Windows', 'Fonts');
  }
  if (deps.platform === 'darwin') {
    return path.posix.join(deps.homeDir, 'Library', 'Fonts', 'FontFoundry');
  }
  return path.posix.join(deps.homeDir, '.local', 'share', 'fonts', 'FontFoundry');
}

function getSystemFontDirs(deps: Pick<InstallerDeps, 'platform' | 'homeDir' | 'windowsDir'>): string[] {
  if (deps.platform === 'win32') {
    return [path.win32.join(deps.windowsDir ?? 'C:\\Windows', 'Fonts')];
  }
  if (deps.platform === 'darwin') {
    return ['/Library/Fonts', '/System/Library/Fonts'];
  }
  return ['/usr/share/fonts', '/usr/local/share/fonts'];
}

function buildWindowsRegistryName(font: LibraryFont): string {
  const suffix = font.format === 'otf' ? '(OpenType)' : '(TrueType)';
  const safeName = font.name.replace(/[\r\n]/g, ' ').trim();
  return `${safeName} ${suffix}`;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
}

const FONT_FILE_EXTS = new Set(['.ttf', '.otf', '.ttc', '.otc']);

export class FontInstaller {
  private db: FontDatabase;
  private deps: InstallerDeps;

  constructor(db: FontDatabase, deps?: Partial<InstallerDeps>) {
    this.db = db;
    this.deps = { ...DEFAULT_DEPS, ...deps };
  }

  getUserInstallDir(): string {
    return getUserFontInstallDir(this.deps);
  }

  async install(libraryFontId: string): Promise<InstallResult> {
    const font = this.db.getLibraryFontById(libraryFontId);
    if (!font) {
      return { ok: false, error: 'Font was not found in your local library.' };
    }

    if (!font.installable || !isInstallableFormat(font.format)) {
      return {
        ok: false,
        error: `${font.format.toUpperCase()} fonts are web preview formats only and cannot be installed directly to the operating system. Import a TTF or OTF file to install.`,
      };
    }

    const existingRecord = this.db.getInstalledByLibraryFontId(font.id);
    if (existingRecord && this.deps.fs.existsSync(existingRecord.installedPath)) {
      return { ok: true, record: existingRecord };
    }

    if (!this.deps.fs.existsSync(font.storedPath)) {
      return { ok: false, error: 'Source font file is missing from your library storage.' };
    }

    const targetDir = this.getUserInstallDir();
    const pathMod = this.deps.platform === 'win32' ? path.win32 : path.posix;
    const baseFileName = sanitizeFileName(pathMod.basename(font.fileName));
    const destPath = pathMod.join(targetDir, baseFileName);

    // Guardrail: never touch protected system font directories
    const systemDirs = getSystemFontDirs(this.deps).map((d) => d.toLowerCase());
    if (systemDirs.some((sd) => destPath.toLowerCase().startsWith(sd))) {
      return { ok: false, error: 'Refused to write inside a protected system font directory.' };
    }

    // Guardrail: never overwrite an unmanaged font file already present in user fonts
    const managedPaths = new Set(
      this.db.getAllInstalledFonts().map((r) => r.installedPath.toLowerCase())
    );
    if (this.deps.fs.existsSync(destPath) && !managedPaths.has(destPath.toLowerCase())) {
      return {
        ok: false,
        error: `A font file named "${baseFileName}" already exists in your user fonts folder and is not managed by FontFoundry. Refusing to overwrite it.`,
      };
    }

    try {
      this.deps.fs.mkdirSync(targetDir, { recursive: true });
      this.deps.fs.copyFileSync(font.storedPath, destPath);

      let registryName: string | null = null;
      if (this.deps.platform === 'win32') {
        registryName = buildWindowsRegistryName(font);
        const psScript = `
$ErrorActionPreference = 'Stop'
$regPath = 'HKCU:\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts'
if (-not (Test-Path $regPath)) { New-Item -Path $regPath -Force | Out-Null }
Set-ItemProperty -Path $regPath -Name $env:FF_REG_NAME -Value $env:FF_FONT_PATH -Type String
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class FFWinFont {
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)]
  public static extern int AddFontResourceW(string lpszFilename);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern IntPtr SendMessageTimeoutW(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam, uint fuFlags, uint uTimeout, out IntPtr lpdwResult);
}
"@
[void][FFWinFont]::AddFontResourceW($env:FF_FONT_PATH)
$res = [IntPtr]::Zero
[void][FFWinFont]::SendMessageTimeoutW([IntPtr]0xffff, 0x001D, [IntPtr]::Zero, [IntPtr]::Zero, 2, 1000, [ref]$res)
`;
        await this.deps.runCommand(
          'powershell.exe',
          ['-NoProfile', '-NonInteractive', '-Command', psScript],
          { FF_REG_NAME: registryName, FF_FONT_PATH: destPath }
        );
      } else if (this.deps.platform === 'linux') {
        try {
          await this.deps.runCommand('fc-cache', ['-f', targetDir]);
        } catch {
          // fc-cache may be absent on minimal containers; file copy still succeeded
        }
      }

      const record = this.db.recordInstalledFont({
        libraryFontId: font.id,
        fontName: font.name,
        installedPath: destPath,
        registryName,
        platform: this.deps.platform,
        managedByFontFoundry: true,
      });

      return { ok: true, record };
    } catch (err) {
      // Clean up copied file if OS registration failed
      try {
        if (this.deps.fs.existsSync(destPath) && !managedPaths.has(destPath.toLowerCase())) {
          this.deps.fs.unlinkSync(destPath);
        }
      } catch {
        // Ignore cleanup failure
      }
      return {
        ok: false,
        error: `Font installation failed: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  async uninstall(libraryFontId: string): Promise<UninstallResult> {
    const record = this.db.getInstalledByLibraryFontId(libraryFontId);
    if (!record) {
      return { ok: false, error: 'This font is not recorded as installed through FontFoundry.' };
    }

    if (!record.managedByFontFoundry) {
      return {
        ok: false,
        error: 'Safety check: FontFoundry only uninstalls fonts that were installed through FontFoundry.',
      };
    }

    // Guardrail: verify target path is strictly within user font install directory
    const targetDir = this.getUserInstallDir().toLowerCase();
    if (!record.installedPath.toLowerCase().startsWith(targetDir)) {
      return {
        ok: false,
        error: 'Safety check: refusing to remove a font outside the FontFoundry user install directory.',
      };
    }

    try {
      if (this.deps.platform === 'win32') {
        const psScript = `
$ErrorActionPreference = 'SilentlyContinue'
$regPath = 'HKCU:\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts'
if ($env:FF_REG_NAME -and (Test-Path $regPath)) {
  Remove-ItemProperty -Path $regPath -Name $env:FF_REG_NAME -ErrorAction SilentlyContinue
}
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class FFWinFontRm {
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)]
  public static extern bool RemoveFontResourceW(string lpszFilename);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern IntPtr SendMessageTimeoutW(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam, uint fuFlags, uint uTimeout, out IntPtr lpdwResult);
}
"@
[void][FFWinFontRm]::RemoveFontResourceW($env:FF_FONT_PATH)
$res = [IntPtr]::Zero
[void][FFWinFontRm]::SendMessageTimeoutW([IntPtr]0xffff, 0x001D, [IntPtr]::Zero, [IntPtr]::Zero, 2, 1000, [ref]$res)
`;
        await this.deps.runCommand(
          'powershell.exe',
          ['-NoProfile', '-NonInteractive', '-Command', psScript],
          { FF_REG_NAME: record.registryName ?? '', FF_FONT_PATH: record.installedPath }
        );
      }

      if (this.deps.fs.existsSync(record.installedPath)) {
        this.deps.fs.unlinkSync(record.installedPath);
      }

      if (this.deps.platform === 'linux') {
        try {
          await this.deps.runCommand('fc-cache', ['-f', this.getUserInstallDir()]);
        } catch {
          // Optional best-effort refresh
        }
      }

      this.db.deleteInstalledRecord(libraryFontId);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: `Could not uninstall font: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  reconcileInstalledRecords(): string[] {
    const removedIds: string[] = [];
    const records: InstalledFontRecord[] = this.db.getAllInstalledFonts();
    for (const rec of records) {
      if (!this.deps.fs.existsSync(rec.installedPath)) {
        this.db.deleteInstalledRecord(rec.libraryFontId);
        removedIds.push(rec.libraryFontId);
      }
    }
    return removedIds;
  }

  scanSystemFonts(): SystemScanResult {
    const reconciledRemovedIds = this.reconcileInstalledRecords();
    const userDir = this.getUserInstallDir();
    const managedPaths = new Set(
      this.db.getAllInstalledFonts().map((r) => r.installedPath.toLowerCase())
    );
    const fonts: SystemFontInfo[] = [];

    const readFontDir = (dir: string, scope: 'user' | 'system', depth = 0): void => {
      if (depth > 2 || !this.deps.fs.existsSync(dir)) return;
      let entries: fs.Dirent[] | string[];
      try {
        entries = this.deps.fs.readdirSync(dir, { withFileTypes: true }) as fs.Dirent[];
      } catch {
        return;
      }
      for (const entry of entries) {
        const name = typeof entry === 'string' ? entry : entry.name;
        const fullPath = this.deps.platform === 'win32' ? path.win32.join(dir, name) : path.posix.join(dir, name);
        if (typeof entry !== 'string' && entry.isDirectory()) {
          readFontDir(fullPath, scope, depth + 1);
          continue;
        }
        const ext = path.extname(name).toLowerCase();
        if (!FONT_FILE_EXTS.has(ext)) continue;
        const displayName = path.basename(name, ext).replace(/[-_]+/g, ' ').trim();
        fonts.push({
          fileName: name,
          displayName,
          format: ext.replace('.', '').toUpperCase(),
          location: fullPath,
          scope,
          managedByFontFoundry: managedPaths.has(fullPath.toLowerCase()),
        });
      }
    };

    readFontDir(userDir, 'user');
    // Also read macOS parent ~/Library/Fonts (read-only)
    if (this.deps.platform === 'darwin') {
      readFontDir(path.posix.join(this.deps.homeDir, 'Library', 'Fonts'), 'user');
    }
    for (const sysDir of getSystemFontDirs(this.deps)) {
      readFontDir(sysDir, 'system');
    }

    // Deduplicate by full path
    const seen = new Set<string>();
    const uniqueFonts = fonts.filter((f) => {
      const k = f.location.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });

    uniqueFonts.sort((a, b) => a.displayName.localeCompare(b.displayName));
    return {
      fonts: uniqueFonts,
      reconciledRemovedIds,
      userFontInstallDir: userDir,
    };
  }
}
