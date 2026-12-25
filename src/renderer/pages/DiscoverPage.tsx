import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Columns2,
  Download,
  FolderPlus,
  Heart,
  Info,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  Sparkles,
  Type,
  WifiOff,
} from 'lucide-react';
import { filterCatalogFonts, getCategoryLabel } from '@shared/fontUtils';
import type { CatalogFont, FontCategory, FontRef } from '@shared/types';
import { loadGoogleFontStylesheet } from '../hooks/useFontLoader';

interface DiscoverPageProps {
  catalog: CatalogFont[];
  favorites: Set<string>;
  compareRefs: FontRef[];
  offlineMode: boolean;
  defaultPreviewText: string;
  defaultPreviewSize: number;
  syncedCatalogAt: string | null;
  syncing: boolean;
  downloadingId: string | null;
  onSyncCatalog: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (ref: FontRef) => void;
  onOpenStudio: (ref: FontRef) => void;
  onInspect: (font: CatalogFont) => void;
  onCollect: (font: CatalogFont) => void;
  onDownload: (font: CatalogFont) => void;
}

const CATEGORIES: Array<{ id: FontCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'sans-serif', label: 'Sans Serif' },
  { id: 'serif', label: 'Serif' },
  { id: 'display', label: 'Display' },
  { id: 'monospace', label: 'Monospace' },
  { id: 'handwriting', label: 'Handwriting' },
];

const QUICK_TAGS = ['all', 'ui', 'editorial', 'minimalist', 'gaming', 'pixel', 'coding', 'logos'];

const CatalogCard: React.FC<{
  font: CatalogFont;
  previewText: string;
  previewSize: number;
  layout: 'grid' | 'list';
  offlineMode: boolean;
  isFavorite: boolean;
  isInCompare: boolean;
  downloading: boolean;
  onToggleFavorite: () => void;
  onToggleCompare: () => void;
  onOpenStudio: () => void;
  onInspect: () => void;
  onCollect: () => void;
  onDownload: () => void;
}> = ({
  font,
  previewText,
  previewSize,
  layout,
  offlineMode,
  isFavorite,
  isInCompare,
  downloading,
  onToggleFavorite,
  onToggleCompare,
  onOpenStudio,
  onInspect,
  onCollect,
  onDownload,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (offlineMode) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          void loadGoogleFontStylesheet(font, offlineMode).then((ok) => {
            if (ok) setLoaded(true);
          });
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [font, offlineMode]);

  const fallbackFamily =
    font.category === 'serif'
      ? 'Georgia, serif'
      : font.category === 'monospace'
        ? '"JetBrains Mono", monospace'
        : font.category === 'handwriting'
          ? 'cursive'
          : 'var(--font-ui)';

  const cssFamily = loaded ? `"${font.googleFontsFamily}", ${fallbackFamily}` : fallbackFamily;

  return (
    <div
      ref={ref}
      className={`group flex flex-col justify-between rounded-xl border transition-all ${
        layout === 'list' ? 'px-5 py-4' : 'p-5'
      }`}
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border)',
        boxShadow: 'var(--shadow-sm)',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'var(--border-strong)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'var(--border)';
      }}
    >
      {/* Meta header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onInspect}
              className="cursor-pointer truncate text-left text-[15px] font-semibold tracking-tight hover:underline"
              style={{ color: 'var(--ink)' }}
            >
              {font.name}
            </button>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
              style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }}
            >
              {getCategoryLabel(font.category)}
            </span>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
              style={{ backgroundColor: 'var(--ok-soft)', color: 'var(--ok)' }}
            >
              {font.license}
            </span>
          </div>
          <div className="mt-1 truncate text-[12px]" style={{ color: 'var(--ink-muted)' }}>
            {font.foundry ?? font.designer ?? font.source} · {font.weights.length}{' '}
            {font.weights.length === 1 ? 'weight' : 'weights'}
            {font.styles.includes('italic') ? ' · Italic' : ''}
            {font.isVariable ? ' · Variable' : ''}
          </div>
        </div>

        <button
          onClick={onToggleFavorite}
          title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors"
          style={{
            borderColor: isFavorite ? 'var(--accent)' : 'var(--border)',
            backgroundColor: isFavorite ? 'var(--accent-soft)' : 'transparent',
            color: isFavorite ? 'var(--accent)' : 'var(--ink-muted)',
          }}
        >
          <Heart size={14} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Live Specimen */}
      <div
        onClick={onOpenStudio}
        className={`cursor-pointer overflow-hidden break-words ${
          layout === 'list' ? 'my-3 py-1' : 'my-6 min-h-[84px]'
        }`}
        style={{
          fontFamily: cssFamily,
          fontSize: `${previewSize}px`,
          lineHeight: 1.22,
          color: 'var(--ink)',
        }}
      >
        {previewText || 'Sphinx of black quartz, judge my vow.'}
      </div>

      {/* Actions bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenStudio}
            className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium transition-colors"
            style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-secondary)' }}
            title="Open in Preview Studio"
          >
            <Type size={13} />
            <span>Studio</span>
          </button>
          <button
            onClick={onToggleCompare}
            className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium transition-colors"
            style={{
              backgroundColor: isInCompare ? 'var(--accent-soft)' : 'var(--bg)',
              color: isInCompare ? 'var(--accent)' : 'var(--ink-secondary)',
            }}
            title="Add to Compare"
          >
            <Columns2 size={13} />
            <span>{isInCompare ? 'Comparing' : 'Compare'}</span>
          </button>
          <button
            onClick={onCollect}
            className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium transition-colors"
            style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-secondary)' }}
            title="Add to Collection"
          >
            <FolderPlus size={13} />
          </button>
          <button
            onClick={onInspect}
            className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium transition-colors"
            style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-secondary)' }}
            title="Font Information"
          >
            <Info size={13} />
          </button>
        </div>

        <button
          onClick={onDownload}
          disabled={downloading || offlineMode}
          className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors disabled:opacity-50"
          style={{
            borderColor: 'var(--border-strong)',
            color: 'var(--ink)',
            backgroundColor: 'transparent',
          }}
          title={offlineMode ? 'Disable Offline Mode to download' : 'Download TTF to My Library'}
        >
          <Download size={13} />
          <span>{downloading ? 'Saving…' : 'Get TTF'}</span>
        </button>
      </div>
    </div>
  );
};

export const DiscoverPage: React.FC<DiscoverPageProps> = ({
  catalog,
  favorites,
  compareRefs,
  offlineMode,
  defaultPreviewText,
  defaultPreviewSize,
  syncedCatalogAt,
  syncing,
  downloadingId,
  onSyncCatalog,
  onToggleFavorite,
  onToggleCompare,
  onOpenStudio,
  onInspect,
  onCollect,
  onDownload,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FontCategory | 'all'>('all');
  const [license, setLicense] = useState('all');
  const [tag, setTag] = useState('all');
  const [sort, setSort] = useState<'popular' | 'name' | 'weights'>('popular');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [previewText, setPreviewText] = useState(defaultPreviewText);
  const [previewSize, setPreviewSize] = useState(defaultPreviewSize);

  const licenses = useMemo(() => {
    const set = new Set<string>();
    for (const f of catalog) set.add(f.license);
    return Array.from(set).sort();
  }, [catalog]);

  const compareIds = useMemo(
    () => new Set(compareRefs.filter((r) => r.type === 'catalog').map((r) => r.id)),
    [compareRefs]
  );

  const filtered = useMemo(
    () =>
      filterCatalogFonts(catalog, {
        search,
        category,
        license,
        tag,
        favoritesOnly,
        favoriteIds: favorites,
        sort,
      }),
    [catalog, search, category, license, tag, favoritesOnly, favorites, sort]
  );

  return (
    <div className="ff-fade-in flex h-full flex-col overflow-hidden">
      {/* Header */}
      <header
        className="border-b px-8 pt-6 pb-5"
        style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-editorial text-[30px] font-semibold tracking-tight leading-none" style={{ color: 'var(--ink)' }}>
              Discover
            </h1>
            <p className="mt-1.5 text-[13px]" style={{ color: 'var(--ink-secondary)' }}>
              Explore {catalog.length} verified open-license typefaces from Google Fonts &amp; Fontsource.
              {syncedCatalogAt && ` Synced ${new Date(syncedCatalogAt).toLocaleDateString()}.`}
            </p>
          </div>

          <button
            onClick={onSyncCatalog}
            disabled={syncing || offlineMode}
            className="flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-[12px] font-medium transition-colors disabled:opacity-50"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            {offlineMode ? <WifiOff size={14} /> : <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />}
            <span>{syncing ? 'Syncing…' : 'Sync Open Catalog'}</span>
          </button>
        </div>

        {/* Live specimen controls */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" style={{ color: 'var(--ink-muted)' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search fonts, designers, foundries…"
              className="w-full rounded-lg border py-2 pr-3 pl-9 text-[13px] outline-none"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border)',
                color: 'var(--ink)',
              }}
            />
          </div>

          <div className="relative min-w-[240px] flex-[1.4]">
            <input
              value={previewText}
              onChange={(e) => setPreviewText(e.target.value)}
              placeholder="Type custom preview text…"
              className="w-full rounded-lg border px-3 py-2 text-[13px] outline-none"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border)',
                color: 'var(--ink)',
              }}
            />
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border px-3 py-2" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <span className="text-[11px] font-medium tabular-nums" style={{ color: 'var(--ink-muted)' }}>
              {previewSize}px
            </span>
            <input
              type="range"
              min={16}
              max={68}
              value={previewSize}
              onChange={(e) => setPreviewSize(Number(e.target.value))}
              className="ff-slider w-24"
            />
          </div>

          <select
            value={license}
            onChange={(e) => setLicense(e.target.value)}
            className="rounded-lg border px-2.5 py-2 text-[12px] font-medium outline-none"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            <option value="all">All Licenses</option>
            {licenses.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'popular' | 'name' | 'weights')}
            className="rounded-lg border px-2.5 py-2 text-[12px] font-medium outline-none"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            <option value="popular">Curated Order</option>
            <option value="name">Alphabetical (A–Z)</option>
            <option value="weights">Most Weights</option>
          </select>

          <div className="flex overflow-hidden rounded-lg border" style={{ borderColor: 'var(--border)' }}>
            <button
              onClick={() => setLayout('grid')}
              className="cursor-pointer p-2"
              style={{
                backgroundColor: layout === 'grid' ? 'var(--bg-subtle)' : 'var(--bg-elevated)',
                color: layout === 'grid' ? 'var(--ink)' : 'var(--ink-muted)',
              }}
              title="Grid view"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              onClick={() => setLayout('list')}
              className="cursor-pointer p-2"
              style={{
                backgroundColor: layout === 'list' ? 'var(--bg-subtle)' : 'var(--bg-elevated)',
                color: layout === 'list' ? 'var(--ink)' : 'var(--ink-muted)',
              }}
              title="Specimen list view"
            >
              <List size={15} />
            </button>
          </div>
        </div>

        {/* Category pills + tag chips */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className="cursor-pointer rounded-full px-3 py-1 text-[12px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--ink)' : 'var(--bg-elevated)',
                    color: active ? 'var(--bg)' : 'var(--ink-secondary)',
                    border: `1px solid ${active ? 'var(--ink)' : 'var(--border)'}`,
                  }}
                >
                  {c.label}
                </button>
              );
            })}
            <button
              onClick={() => setFavoritesOnly((v) => !v)}
              className="flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium transition-colors"
              style={{
                backgroundColor: favoritesOnly ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                color: favoritesOnly ? 'var(--accent)' : 'var(--ink-secondary)',
                border: `1px solid ${favoritesOnly ? 'var(--accent)' : 'var(--border)'}`,
              }}
            >
              <Heart size={12} fill={favoritesOnly ? 'currentColor' : 'none'} />
              <span>Saved</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {QUICK_TAGS.map((t) => (
              <button
                key={t}
                onClick={() => setTag(t)}
                className="cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium capitalize transition-colors"
                style={{
                  backgroundColor: tag === t ? 'var(--accent-soft)' : 'transparent',
                  color: tag === t ? 'var(--accent)' : 'var(--ink-muted)',
                }}
              >
                {t === 'all' ? 'Any tag' : t}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        {offlineMode && (
          <div
            className="mb-5 flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-[12px]"
            style={{
              backgroundColor: 'var(--warn-soft)',
              borderColor: 'transparent',
              color: 'var(--warn)',
            }}
          >
            <Sparkles size={14} />
            <span>
              Offline-Only Mode is active. External web font previews and downloads are paused; local library fonts remain fully live.
            </span>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-[15px] font-medium" style={{ color: 'var(--ink)' }}>
              No fonts match your current filters.
            </p>
            <button
              onClick={() => {
                setSearch('');
                setCategory('all');
                setLicense('all');
                setTag('all');
                setFavoritesOnly(false);
              }}
              className="mt-3 cursor-pointer rounded-lg border px-3.5 py-1.5 text-[12px] font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div
            className={
              layout === 'grid'
                ? 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'
                : 'flex flex-col gap-3'
            }
          >
            {filtered.map((font) => (
              <CatalogCard
                key={font.id}
                font={font}
                previewText={previewText}
                previewSize={previewSize}
                layout={layout}
                offlineMode={offlineMode}
                isFavorite={favorites.has(font.id)}
                isInCompare={compareIds.has(font.id)}
                downloading={downloadingId === font.id}
                onToggleFavorite={() => onToggleFavorite(font.id)}
                onToggleCompare={() => onToggleCompare({ type: 'catalog', id: font.id })}
                onOpenStudio={() => onOpenStudio({ type: 'catalog', id: font.id })}
                onInspect={() => onInspect(font)}
                onCollect={() => onCollect(font)}
                onDownload={() => onDownload(font)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
