import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Columns2,
  FolderOpen,
  FolderPlus,
  HardDriveDownload,
  Heart,
  Info,
  Search,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  filterLibraryFonts,
  formatBytes,
  getCategoryLabel,
  getWeightLabel,
} from '@shared/fontUtils';
import type { FontCategory, FontFormat, FontRef, LibraryFont } from '@shared/types';
import { useLibraryFontFace } from '../hooks/useFontLoader';

interface LibraryPageProps {
  fonts: LibraryFont[];
  compareRefs: FontRef[];
  onImportFiles: () => void;
  onImportFolder: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (ref: FontRef) => void;
  onOpenStudio: (ref: FontRef) => void;
  onInspect: (font: LibraryFont) => void;
  onCollect: (font: LibraryFont) => void;
  onInstall: (font: LibraryFont) => void;
  onUninstall: (font: LibraryFont) => void;
  onRemove: (font: LibraryFont) => void;
}

const LibraryFontRow: React.FC<{
  font: LibraryFont;
  isInCompare: boolean;
  onToggleFavorite: () => void;
  onToggleCompare: () => void;
  onOpenStudio: () => void;
  onInspect: () => void;
  onCollect: () => void;
  onInstall: () => void;
  onUninstall: () => void;
  onRemove: () => void;
}> = ({
  font,
  isInCompare,
  onToggleFavorite,
  onToggleCompare,
  onOpenStudio,
  onInspect,
  onCollect,
  onInstall,
  onUninstall,
  onRemove,
}) => {
  const cssFamily = useLibraryFontFace(font);

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border p-5 transition-colors"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onInspect}
              className="cursor-pointer text-left text-[15px] font-semibold tracking-tight hover:underline"
              style={{ color: 'var(--ink)' }}
            >
              {font.name}
            </button>
            <span
              className="font-code rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
              style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }}
            >
              {font.format}
            </span>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: font.installable ? 'var(--ok-soft)' : 'var(--warn-soft)',
                color: font.installable ? 'var(--ok)' : 'var(--warn)',
              }}
            >
              {font.installable ? 'OS Installable' : 'Web Preview Only'}
            </span>
            {font.installedRecord && (
              <span
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <CheckCircle2 size={10} />
                Installed
              </span>
            )}
          </div>
          <div className="mt-1 text-[12px]" style={{ color: 'var(--ink-muted)' }}>
            {font.family} · {getCategoryLabel(font.category)} · {getWeightLabel(font.weight)} ·{' '}
            {font.style} · {formatBytes(font.fileSize)}
            {font.foundry ? ` · ${font.foundry}` : ''}
          </div>
        </div>

        <button
          onClick={onToggleFavorite}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border"
          style={{
            borderColor: font.isFavorite ? 'var(--accent)' : 'var(--border)',
            backgroundColor: font.isFavorite ? 'var(--accent-soft)' : 'transparent',
            color: font.isFavorite ? 'var(--accent)' : 'var(--ink-muted)',
          }}
          title="Toggle favorite"
        >
          <Heart size={14} fill={font.isFavorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Live local specimen */}
      <div
        onClick={onOpenStudio}
        className="cursor-pointer truncate py-1 text-[30px] leading-snug"
        style={{
          fontFamily: cssFamily ? `"${cssFamily}", sans-serif` : 'inherit',
          color: 'var(--ink)',
        }}
      >
        Sphinx of black quartz, judge my vow — 0123456789
      </div>

      {/* Actions */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={onOpenStudio}
            className="flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium"
            style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-secondary)' }}
          >
            <Type size={13} />
            <span>Studio</span>
          </button>
          <button
            onClick={onToggleCompare}
            className="flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium"
            style={{
              backgroundColor: isInCompare ? 'var(--accent-soft)' : 'var(--bg)',
              color: isInCompare ? 'var(--accent)' : 'var(--ink-secondary)',
            }}
          >
            <Columns2 size={13} />
            <span>{isInCompare ? 'Comparing' : 'Compare'}</span>
          </button>
          <button
            onClick={onCollect}
            className="flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium"
            style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-secondary)' }}
          >
            <FolderPlus size={13} />
            <span>Collect</span>
          </button>
          <button
            onClick={onInspect}
            className="flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium"
            style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-secondary)' }}
          >
            <Info size={13} />
            <span>Info</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {font.installable ? (
            font.installedRecord ? (
              <button
                onClick={onUninstall}
                className="flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[12px] font-medium"
                style={{
                  borderColor: 'var(--danger)',
                  color: 'var(--danger)',
                  backgroundColor: 'var(--danger-soft)',
                }}
              >
                <span>Uninstall</span>
              </button>
            ) : (
              <button
                onClick={onInstall}
                className="flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-[12px] font-medium text-white"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <HardDriveDownload size={13} />
                <span>Install</span>
              </button>
            )
          ) : (
            <span className="text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
              Web-only format
            </span>
          )}
          <button
            onClick={onRemove}
            title="Remove from library"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};

export const LibraryPage: React.FC<LibraryPageProps> = ({
  fonts,
  compareRefs,
  onImportFiles,
  onImportFolder,
  onToggleFavorite,
  onToggleCompare,
  onOpenStudio,
  onInspect,
  onCollect,
  onInstall,
  onUninstall,
  onRemove,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FontCategory | 'all'>('all');
  const [format, setFormat] = useState<FontFormat | 'all'>('all');
  const [style, setStyle] = useState<'all' | 'normal' | 'italic'>('all');
  const [weight, setWeight] = useState<number | 'all'>('all');
  const [installability, setInstallability] = useState<'all' | 'installable' | 'web-only' | 'installed'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const compareIds = useMemo(
    () => new Set(compareRefs.filter((r) => r.type === 'library').map((r) => r.id)),
    [compareRefs]
  );

  const filtered = useMemo(
    () =>
      filterLibraryFonts(fonts, {
        search,
        category,
        format,
        style,
        weight,
        installability,
        favoritesOnly,
      }),
    [fonts, search, category, format, style, weight, installability, favoritesOnly]
  );

  const installableCount = fonts.filter((f) => f.installable).length;
  const webOnlyCount = fonts.length - installableCount;

  return (
    <div className="ff-fade-in flex h-full flex-col overflow-hidden">
      <header
        className="border-b px-8 pt-6 pb-5"
        style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-editorial text-[30px] font-semibold tracking-tight leading-none" style={{ color: 'var(--ink)' }}>
              My Library
            </h1>
            <p className="mt-1.5 text-[13px]" style={{ color: 'var(--ink-secondary)' }}>
              {fonts.length} local {fonts.length === 1 ? 'font' : 'fonts'} · {installableCount} OS-installable (TTF/OTF) · {webOnlyCount} web preview only (WOFF/WOFF2)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onImportFolder}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[12px] font-medium"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
            >
              <FolderOpen size={14} />
              <span>Import Folder</span>
            </button>
            <button
              onClick={onImportFiles}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12px] font-medium text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Upload size={14} />
              <span>Import Files</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" style={{ color: 'var(--ink-muted)' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search imported fonts…"
              className="w-full rounded-lg border py-2 pr-3 pl-9 text-[13px] outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as FontCategory | 'all')}
            className="rounded-lg border px-2.5 py-2 text-[12px]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            <option value="all">All Categories</option>
            <option value="sans-serif">Sans Serif</option>
            <option value="serif">Serif</option>
            <option value="display">Display</option>
            <option value="monospace">Monospace</option>
            <option value="handwriting">Handwriting</option>
          </select>

          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as FontFormat | 'all')}
            className="rounded-lg border px-2.5 py-2 text-[12px]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            <option value="all">All Formats</option>
            <option value="ttf">TTF</option>
            <option value="otf">OTF</option>
            <option value="woff">WOFF</option>
            <option value="woff2">WOFF2</option>
          </select>

          <select
            value={style}
            onChange={(e) => setStyle(e.target.value as 'all' | 'normal' | 'italic')}
            className="rounded-lg border px-2.5 py-2 text-[12px]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            <option value="all">All Styles</option>
            <option value="normal">Normal</option>
            <option value="italic">Italic</option>
          </select>

          <select
            value={weight}
            onChange={(e) => setWeight(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="rounded-lg border px-2.5 py-2 text-[12px]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            <option value="all">All Weights</option>
            {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>

          <select
            value={installability}
            onChange={(e) => setInstallability(e.target.value as 'all' | 'installable' | 'web-only' | 'installed')}
            className="rounded-lg border px-2.5 py-2 text-[12px]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            <option value="all">All Statuses</option>
            <option value="installable">OS Installable</option>
            <option value="web-only">Web Preview Only</option>
            <option value="installed">Installed</option>
          </select>

          <button
            onClick={() => setFavoritesOnly((v) => !v)}
            className="flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-2 text-[12px] font-medium"
            style={{
              backgroundColor: favoritesOnly ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              borderColor: favoritesOnly ? 'var(--accent)' : 'var(--border)',
              color: favoritesOnly ? 'var(--accent)' : 'var(--ink-secondary)',
            }}
          >
            <Heart size={13} fill={favoritesOnly ? 'currentColor' : 'none'} />
            <span>Favorites</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        {fonts.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed py-20 text-center"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <Upload size={34} style={{ color: 'var(--accent)' }} />
            <h2 className="mt-4 text-[17px] font-semibold" style={{ color: 'var(--ink)' }}>
              Your personal font library is empty
            </h2>
            <p className="mt-1.5 max-w-md text-[13px]" style={{ color: 'var(--ink-secondary)' }}>
              Drag and drop <span className="font-code">.ttf</span>, <span className="font-code">.otf</span>,{' '}
              <span className="font-code">.woff</span>, or <span className="font-code">.woff2</span> files anywhere in this window, or download open-license typefaces from Discover.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                onClick={onImportFiles}
                className="cursor-pointer rounded-lg px-4 py-2 text-[13px] font-medium text-white"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Import Font Files
              </button>
              <button
                onClick={onImportFolder}
                className="cursor-pointer rounded-lg border px-4 py-2 text-[13px] font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                Import Folder
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-[14px]" style={{ color: 'var(--ink-muted)' }}>
            No fonts in your library match the selected filters.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((font) => (
              <LibraryFontRow
                key={font.id}
                font={font}
                isInCompare={compareIds.has(font.id)}
                onToggleFavorite={() => onToggleFavorite(font.id)}
                onToggleCompare={() => onToggleCompare({ type: 'library', id: font.id })}
                onOpenStudio={() => onOpenStudio({ type: 'library', id: font.id })}
                onInspect={() => onInspect(font)}
                onCollect={() => onCollect(font)}
                onInstall={() => onInstall(font)}
                onUninstall={() => onUninstall(font)}
                onRemove={() => onRemove(font)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
