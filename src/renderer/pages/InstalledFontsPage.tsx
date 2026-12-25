import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FolderOpen,
  HardDriveDownload,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { sanitizeDisplayPath } from '@shared/fontUtils';
import type { InstalledFontRecord, LibraryFont, SystemFontInfo } from '@shared/types';

interface InstalledFontsPageProps {
  installedRecords: InstalledFontRecord[];
  libraryFonts: LibraryFont[];
  systemFonts: SystemFontInfo[];
  userFontInstallDir: string;
  platform: string;
  scanning: boolean;
  onRefresh: () => void;
  onInstall: (font: LibraryFont) => void;
  onUninstall: (font: LibraryFont) => void;
}

export const InstalledFontsPage: React.FC<InstalledFontsPageProps> = ({
  installedRecords,
  libraryFonts,
  systemFonts,
  userFontInstallDir,
  platform,
  scanning,
  onRefresh,
  onInstall,
  onUninstall,
}) => {
  const [tab, setTab] = useState<'managed' | 'system'>('managed');
  const [search, setSearch] = useState('');

  const libraryById = useMemo(() => {
    const map = new Map<string, LibraryFont>();
    for (const f of libraryFonts) map.set(f.id, f);
    return map;
  }, [libraryFonts]);

  const readyToInstall = useMemo(
    () => libraryFonts.filter((f) => f.installable && !f.installedRecord),
    [libraryFonts]
  );

  const filteredSystem = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return systemFonts;
    return systemFonts.filter(
      (f) => f.displayName.toLowerCase().includes(q) || f.fileName.toLowerCase().includes(q)
    );
  }, [systemFonts, search]);

  return (
    <div className="ff-fade-in flex h-full flex-col overflow-hidden">
      <header
        className="border-b px-8 pt-6 pb-5"
        style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-editorial text-[30px] font-semibold tracking-tight leading-none" style={{ color: 'var(--ink)' }}>
              Installed Fonts
            </h1>
            <p className="mt-1.5 text-[13px]" style={{ color: 'var(--ink-secondary)' }}>
              Manage user-scoped fonts installed through FontFoundry. System fonts are strictly read-only and never overwritten.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => void window.fontFoundry.revealDirectory('fonts')}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-medium"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
            >
              <FolderOpen size={14} />
              <span>Open User Fonts</span>
            </button>
            <button
              onClick={onRefresh}
              disabled={scanning}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12px] font-medium text-white disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <RefreshCw size={14} className={scanning ? 'animate-spin' : ''} />
              <span>{scanning ? 'Scanning…' : 'Refresh Library'}</span>
            </button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border p-4" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <div className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              Managed by FontFoundry
            </div>
            <div className="mt-1 text-[26px] font-semibold tabular-nums" style={{ color: 'var(--ink)' }}>
              {installedRecords.length}
            </div>
          </div>
          <div className="rounded-xl border p-4" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <div className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              Detected on System
            </div>
            <div className="mt-1 text-[26px] font-semibold tabular-nums" style={{ color: 'var(--ink)' }}>
              {systemFonts.length}
            </div>
          </div>
          <div className="rounded-xl border p-4" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <div className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              User Install Target
            </div>
            <div className="font-code mt-1.5 truncate text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
              {sanitizeDisplayPath(userFontInstallDir, platform)}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-5 flex items-center gap-2">
          <button
            onClick={() => setTab('managed')}
            className="cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-medium"
            style={{
              backgroundColor: tab === 'managed' ? 'var(--ink)' : 'var(--bg-elevated)',
              color: tab === 'managed' ? 'var(--bg)' : 'var(--ink-secondary)',
              border: `1px solid ${tab === 'managed' ? 'var(--ink)' : 'var(--border)'}`,
            }}
          >
            Managed ({installedRecords.length})
          </button>
          <button
            onClick={() => setTab('system')}
            className="cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-medium"
            style={{
              backgroundColor: tab === 'system' ? 'var(--ink)' : 'var(--bg-elevated)',
              color: tab === 'system' ? 'var(--bg)' : 'var(--ink-secondary)',
              border: `1px solid ${tab === 'system' ? 'var(--ink)' : 'var(--border)'}`,
            }}
          >
            System Fonts ({systemFonts.length})
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        {tab === 'managed' ? (
          <div className="space-y-6">
            {installedRecords.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-14 text-center" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}>
                <HardDriveDownload size={30} style={{ color: 'var(--ink-muted)' }} />
                <p className="mt-3 text-[15px] font-medium" style={{ color: 'var(--ink)' }}>
                  No fonts installed through FontFoundry yet
                </p>
                <p className="mt-1 max-w-md text-[13px]" style={{ color: 'var(--ink-muted)' }}>
                  Import or download a TTF/OTF font into My Library, then click Install to register it cleanly for your user account.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {installedRecords.map((rec) => {
                  const libFont = libraryById.get(rec.libraryFontId);
                  return (
                    <div
                      key={rec.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4"
                      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 size={15} style={{ color: 'var(--ok)' }} />
                          <span className="truncate text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>
                            {rec.fontName}
                          </span>
                          <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: 'var(--ok-soft)', color: 'var(--ok)' }}>
                            Managed
                          </span>
                        </div>
                        <div className="font-code mt-1 truncate text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                          {sanitizeDisplayPath(rec.installedPath, platform)}
                        </div>
                        <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                          Installed {new Date(rec.installedAt).toLocaleString()}
                          {libFont?.license ? ` · ${libFont.license}` : ''}
                        </div>
                      </div>

                      {libFont && (
                        <button
                          onClick={() => onUninstall(libFont)}
                          className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium"
                          style={{
                            borderColor: 'var(--danger)',
                            color: 'var(--danger)',
                            backgroundColor: 'var(--danger-soft)',
                          }}
                        >
                          <Trash2 size={13} />
                          <span>Uninstall</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick install from library */}
            {readyToInstall.length > 0 && (
              <div>
                <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                  Ready to Install from My Library ({readyToInstall.length})
                </h2>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {readyToInstall.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3"
                      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
                          {f.name}
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                          {f.format.toUpperCase()} · {f.license ?? 'License not specified'}
                        </div>
                      </div>
                      <button
                        onClick={() => onInstall(f)}
                        className="shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-[12px] font-medium text-white"
                        style={{ backgroundColor: 'var(--accent)' }}
                      >
                        Install
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-[240px] flex-1 max-w-md">
                <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" style={{ color: 'var(--ink-muted)' }} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search detected system fonts…"
                  className="w-full rounded-lg border py-2 pr-3 pl-9 text-[13px] outline-none"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                />
              </div>
              <div className="flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
                <ShieldCheck size={14} style={{ color: 'var(--ok)' }} />
                <span>Protected — read-only inspection</span>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-subtle)' }}>
                    <th className="px-4 py-2.5 font-semibold" style={{ color: 'var(--ink-muted)' }}>Font Name</th>
                    <th className="px-4 py-2.5 font-semibold" style={{ color: 'var(--ink-muted)' }}>Format</th>
                    <th className="px-4 py-2.5 font-semibold" style={{ color: 'var(--ink-muted)' }}>Scope</th>
                    <th className="px-4 py-2.5 font-semibold" style={{ color: 'var(--ink-muted)' }}>Location</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSystem.slice(0, 250).map((f) => (
                    <tr key={f.location} className="border-t" style={{ borderColor: 'var(--border)' }}>
                      <td className="px-4 py-2 font-medium" style={{ color: 'var(--ink)' }}>
                        {f.displayName}
                        {f.managedByFontFoundry && (
                          <span className="ml-2 rounded px-1.5 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: 'var(--ok-soft)', color: 'var(--ok)' }}>
                            FontFoundry
                          </span>
                        )}
                      </td>
                      <td className="font-code px-4 py-2" style={{ color: 'var(--ink-secondary)' }}>{f.format}</td>
                      <td className="px-4 py-2 capitalize" style={{ color: 'var(--ink-secondary)' }}>{f.scope}</td>
                      <td className="font-code px-4 py-2 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                        {sanitizeDisplayPath(f.location, platform)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredSystem.length > 250 && (
                <div className="border-t px-4 py-2.5 text-center text-[11px]" style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}>
                  Showing first 250 of {filteredSystem.length} detected fonts. Refine your search to filter.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
