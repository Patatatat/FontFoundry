import React from 'react';
import {
  Download,
  ExternalLink,
  FolderOpen,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { sanitizeDisplayPath } from '@shared/fontUtils';
import type { AppSettings, DataPathsInfo, ThemeMode } from '@shared/types';

interface SettingsPageProps {
  settings: AppSettings;
  paths: DataPathsInfo;
  appVersion: string;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: () => void;
}

const THIRD_PARTY = [
  { name: 'Electron', license: 'MIT', purpose: 'Cross-platform desktop runtime' },
  { name: 'React & React DOM', license: 'MIT', purpose: 'User interface framework' },
  { name: 'TypeScript', license: 'Apache-2.0', purpose: 'Static typing' },
  { name: 'Tailwind CSS', license: 'MIT', purpose: 'Styling system' },
  { name: 'Lucide React', license: 'ISC', purpose: 'Open-source icon set' },
  { name: 'sql.js (SQLite WASM)', license: 'MIT', purpose: 'Local embedded SQLite database' },
  { name: 'opentype.js', license: 'MIT', purpose: 'Binary TTF/OTF/WOFF parser' },
  { name: 'wawoff2', license: 'Apache-2.0', purpose: 'WOFF2 decompression' },
  { name: '@fontsource/inter', license: 'OFL-1.1 / MIT', purpose: 'Bundled UI typeface' },
  { name: '@fontsource/fraunces', license: 'OFL-1.1 / MIT', purpose: 'Bundled editorial display typeface' },
  { name: '@fontsource/jetbrains-mono', license: 'OFL-1.1 / MIT', purpose: 'Bundled monospace typeface' },
  { name: 'Vite / Vitest', license: 'MIT', purpose: 'Build tool & test runner' },
  { name: 'electron-builder', license: 'MIT', purpose: 'Desktop installer packaging' },
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  paths,
  appVersion,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
}) => {
  return (
    <div className="ff-fade-in flex h-full flex-col overflow-hidden">
      <header className="border-b px-8 pt-6 pb-5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
        <h1 className="font-editorial text-[30px] font-semibold tracking-tight leading-none" style={{ color: 'var(--ink)' }}>
          Settings
        </h1>
        <p className="mt-1.5 text-[13px]" style={{ color: 'var(--ink-secondary)' }}>
          Configure appearance, privacy controls, local data backups, and inspect open-source licenses.
        </p>
      </header>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-3xl space-y-6 pb-10">
          {/* Appearance */}
          <section className="rounded-xl border p-6" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <h2 className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>Appearance</h2>
            <p className="mt-0.5 text-[12px]" style={{ color: 'var(--ink-muted)' }}>
              Choose how FontFoundry looks across sessions.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => onUpdateSettings({ theme: mode })}
                  className="cursor-pointer rounded-lg border py-2.5 text-[13px] font-medium capitalize transition-colors"
                  style={{
                    backgroundColor: settings.theme === mode ? 'var(--accent-soft)' : 'var(--bg)',
                    borderColor: settings.theme === mode ? 'var(--accent)' : 'var(--border)',
                    color: settings.theme === mode ? 'var(--accent)' : 'var(--ink)',
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  Default Preview Text
                </label>
                <input
                  value={settings.defaultPreviewText}
                  onChange={(e) => onUpdateSettings({ defaultPreviewText: e.target.value })}
                  className="w-full rounded-lg border px-3 py-2 text-[13px] outline-none"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  Default Preview Size ({settings.defaultPreviewSize}px)
                </label>
                <input
                  type="range"
                  min={18}
                  max={64}
                  value={settings.defaultPreviewSize}
                  onChange={(e) => onUpdateSettings({ defaultPreviewSize: Number(e.target.value) })}
                  className="ff-slider mt-3 w-full"
                />
              </div>
            </div>
          </section>

          {/* Privacy & Safety */}
          <section className="rounded-xl border p-6" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2">
              <ShieldCheck size={17} style={{ color: 'var(--ok)' }} />
              <h2 className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>Privacy &amp; Safety</h2>
            </div>
            <p className="mt-1 text-[12px]" style={{ color: 'var(--ink-muted)' }}>
              FontFoundry has zero telemetry, zero analytics, zero accounts, and never uploads personal font files.
            </p>

            <div className="mt-4 divide-y" style={{ borderColor: 'var(--border)' }}>
              <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
                <div>
                  <div className="text-[13px] font-medium" style={{ color: 'var(--ink)' }}>Offline-Only Mode</div>
                  <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                    Disable all external requests for Google Fonts previews, catalog sync, and downloads.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.offlineMode}
                  onChange={(e) => onUpdateSettings({ offlineMode: e.target.checked })}
                  className="h-4 w-4 accent-[#c8553d]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
                <div>
                  <div className="text-[13px] font-medium" style={{ color: 'var(--ink)' }}>Confirm before installing fonts</div>
                  <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                    Show destination path and license details before adding a font to your OS profile.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.confirmBeforeInstall}
                  onChange={(e) => onUpdateSettings({ confirmBeforeInstall: e.target.checked })}
                  className="h-4 w-4 accent-[#c8553d]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
                <div>
                  <div className="text-[13px] font-medium" style={{ color: 'var(--ink)' }}>Confirm before uninstalling fonts</div>
                  <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                    Prompt for confirmation before unregistering a FontFoundry-managed font.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.confirmBeforeUninstall}
                  onChange={(e) => onUpdateSettings({ confirmBeforeUninstall: e.target.checked })}
                  className="h-4 w-4 accent-[#c8553d]"
                />
              </label>
            </div>
          </section>

          {/* Local Storage & Backups */}
          <section className="rounded-xl border p-6" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <h2 className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>Local Data &amp; Backups</h2>
            <div className="mt-3 space-y-2 rounded-lg border p-3.5 text-[12px]" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
              <div className="flex flex-wrap justify-between gap-2">
                <span style={{ color: 'var(--ink-muted)' }}>SQLite Database</span>
                <span className="font-code" style={{ color: 'var(--ink-secondary)' }}>
                  {sanitizeDisplayPath(paths.databasePath, paths.platform)}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span style={{ color: 'var(--ink-muted)' }}>Library Storage</span>
                <span className="font-code" style={{ color: 'var(--ink-secondary)' }}>
                  {sanitizeDisplayPath(paths.libraryDir, paths.platform)}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span style={{ color: 'var(--ink-muted)' }}>User Fonts Directory</span>
                <span className="font-code" style={{ color: 'var(--ink-secondary)' }}>
                  {sanitizeDisplayPath(paths.userFontInstallDir, paths.platform)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => void window.fontFoundry.revealDirectory('data')}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                <FolderOpen size={14} />
                <span>Open Data Folder</span>
              </button>
              <button
                onClick={onExportBackup}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                <Download size={14} />
                <span>Export Collections JSON</span>
              </button>
              <button
                onClick={onImportBackup}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                <Upload size={14} />
                <span>Import Backup JSON</span>
              </button>
            </div>
          </section>

          {/* Open-Source Info */}
          <section className="rounded-xl border p-6" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>
                  FontFoundry v{appVersion}
                </h2>
                <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                  Open-source under the MIT License · Exclusively free &amp; open-source stack
                </p>
              </div>
              <button
                onClick={() => void window.fontFoundry.openExternalUrl('https://github.com/Patatatat/FontFoundry')}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                <ExternalLink size={13} />
                <span>GitHub Repository</span>
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-lg border" style={{ borderColor: 'var(--border)' }}>
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-subtle)' }}>
                    <th className="px-3 py-2 font-semibold" style={{ color: 'var(--ink-muted)' }}>Library</th>
                    <th className="px-3 py-2 font-semibold" style={{ color: 'var(--ink-muted)' }}>License</th>
                    <th className="px-3 py-2 font-semibold" style={{ color: 'var(--ink-muted)' }}>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {THIRD_PARTY.map((pkg) => (
                    <tr key={pkg.name} className="border-t" style={{ borderColor: 'var(--border)' }}>
                      <td className="px-3 py-1.5 font-medium" style={{ color: 'var(--ink)' }}>{pkg.name}</td>
                      <td className="font-code px-3 py-1.5 text-[11px]" style={{ color: 'var(--ok)' }}>{pkg.license}</td>
                      <td className="px-3 py-1.5" style={{ color: 'var(--ink-secondary)' }}>{pkg.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
