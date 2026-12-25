import React from 'react';
import {
  CheckCircle2,
  Columns2,
  Download,
  ExternalLink,
  FolderPlus,
  HardDriveDownload,
  Heart,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  formatBytes,
  getCategoryLabel,
  getWeightLabel,
  sanitizeDisplayPath,
} from '@shared/fontUtils';
import type { CatalogFont, FontCategory, LibraryFont } from '@shared/types';
import { useCatalogFontFace, useLibraryFontFace } from '../hooks/useFontLoader';

export type InspectTarget =
  | { type: 'catalog'; font: CatalogFont }
  | { type: 'library'; font: LibraryFont };

interface FontDetailDrawerProps {
  target: InspectTarget | null;
  offlineMode: boolean;
  platform: string;
  isCatalogFavorite: boolean;
  isInCompare: boolean;
  onClose: () => void;
  onOpenStudio: () => void;
  onToggleCompare: () => void;
  onToggleFavorite: () => void;
  onAddToCollection: () => void;
  onDownloadCatalog?: (font: CatalogFont) => void;
  onInstallLibrary?: (font: LibraryFont) => void;
  onUninstallLibrary?: (font: LibraryFont) => void;
  onUpdateCategory?: (id: string, category: FontCategory | null) => void;
  downloading?: boolean;
}

const CATEGORIES: FontCategory[] = ['sans-serif', 'serif', 'display', 'monospace', 'handwriting'];

const MetaRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div
    className="flex items-start justify-between gap-4 border-b py-2.5 text-[13px]"
    style={{ borderColor: 'var(--border)' }}
  >
    <span className="shrink-0" style={{ color: 'var(--ink-muted)' }}>
      {label}
    </span>
    <span className="text-right font-medium break-words" style={{ color: 'var(--ink)' }}>
      {value}
    </span>
  </div>
);

export const FontDetailDrawer: React.FC<FontDetailDrawerProps> = ({
  target,
  offlineMode,
  platform,
  isCatalogFavorite,
  isInCompare,
  onClose,
  onOpenStudio,
  onToggleCompare,
  onToggleFavorite,
  onAddToCollection,
  onDownloadCatalog,
  onInstallLibrary,
  onUninstallLibrary,
  onUpdateCategory,
  downloading,
}) => {
  const catalogFont = target?.type === 'catalog' ? target.font : null;
  const libraryFont = target?.type === 'library' ? target.font : null;
  const catalogLoaded = useCatalogFontFace(catalogFont, offlineMode);
  const libraryCssFamily = useLibraryFontFace(libraryFont);

  if (!target) return null;

  const isCatalog = target.type === 'catalog';
  const name = target.font.name;
  const fontFamilyCss = isCatalog
    ? catalogLoaded
      ? `"${target.font.googleFontsFamily}", sans-serif`
      : 'inherit'
    : libraryCssFamily
      ? `"${libraryCssFamily}", sans-serif`
      : 'inherit';

  const isFavorite = isCatalog ? isCatalogFavorite : target.font.isFavorite;
  const licenseUrl = target.font.licenseUrl;
  const sourceUrl = target.font.sourceUrl;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      style={{ backgroundColor: 'rgba(0,0,0,0.32)' }}
      onClick={onClose}
    >
      <aside
        className="ff-fade-in flex h-full w-full max-w-md flex-col border-l"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border)',
          boxShadow: 'var(--shadow-md)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between border-b px-6 py-5"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0 pr-3">
            <div className="flex items-center gap-2">
              <span
                className="rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }}
              >
                {isCatalog ? 'Catalog Font' : target.font.format.toUpperCase()}
              </span>
              {!isCatalog && (
                <span
                  className="rounded px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    backgroundColor: target.font.installable ? 'var(--ok-soft)' : 'var(--warn-soft)',
                    color: target.font.installable ? 'var(--ok)' : 'var(--warn)',
                  }}
                >
                  {target.font.installable ? 'Installable' : 'Web Preview Only'}
                </span>
              )}
            </div>
            <h2 className="mt-2 truncate text-[22px] font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
              {name}
            </h2>
            <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
              {target.font.foundry ?? target.font.designer ?? 'Foundry not specified'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* Specimen */}
          <div
            className="rounded-xl border p-5"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <div
              className="text-[34px] leading-tight tracking-tight"
              style={{ fontFamily: fontFamilyCss, color: 'var(--ink)' }}
            >
              Aa Bb Cc 0123
            </div>
            <p
              className="mt-2 text-[14px] leading-relaxed"
              style={{ fontFamily: fontFamilyCss, color: 'var(--ink-secondary)' }}
            >
              Sphinx of black quartz, judge my vow.
            </p>
          </div>

          {/* Primary Actions */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={onOpenStudio}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-medium"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--border)',
                color: 'var(--ink)',
              }}
            >
              <Type size={14} />
              <span>Preview Studio</span>
            </button>
            <button
              onClick={onToggleCompare}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-medium"
              style={{
                backgroundColor: isInCompare ? 'var(--accent-soft)' : 'var(--bg)',
                borderColor: isInCompare ? 'var(--accent)' : 'var(--border)',
                color: isInCompare ? 'var(--accent)' : 'var(--ink)',
              }}
            >
              <Columns2 size={14} />
              <span>{isInCompare ? 'In Compare' : 'Compare'}</span>
            </button>
            <button
              onClick={onToggleFavorite}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-medium"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--border)',
                color: isFavorite ? 'var(--accent)' : 'var(--ink)',
              }}
            >
              <Heart size={14} fill={isFavorite ? 'currentColor' : 'none'} />
              <span>{isFavorite ? 'Saved' : 'Favorite'}</span>
            </button>
            <button
              onClick={onAddToCollection}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-medium"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--border)',
                color: 'var(--ink)',
              }}
            >
              <FolderPlus size={14} />
              <span>Collect</span>
            </button>
          </div>

          {isCatalog && onDownloadCatalog && (
            <button
              onClick={() => onDownloadCatalog(target.font)}
              disabled={downloading}
              className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-medium text-white disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Download size={15} />
              <span>{downloading ? 'Downloading…' : 'Save to My Library (TTF)'}</span>
            </button>
          )}

          {!isCatalog && target.font.installable && (
            <div className="mt-3">
              {target.font.installedRecord ? (
                <button
                  onClick={() => onUninstallLibrary?.(target.font)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-[13px] font-medium"
                  style={{
                    borderColor: 'var(--danger)',
                    color: 'var(--danger)',
                    backgroundColor: 'var(--danger-soft)',
                  }}
                >
                  <Trash2 size={15} />
                  <span>Uninstall from System</span>
                </button>
              ) : (
                <button
                  onClick={() => onInstallLibrary?.(target.font)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-medium text-white"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <HardDriveDownload size={15} />
                  <span>Install on System</span>
                </button>
              )}
            </div>
          )}

          {isCatalog && target.font.description && (
            <p className="mt-5 text-[13px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {target.font.description}
            </p>
          )}

          {/* Metadata table (honest — never invents missing fields) */}
          <div className="mt-6">
            <h3
              className="mb-2 text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--ink-muted)' }}
            >
              Typeface Information
            </h3>
            <MetaRow label="Font Family" value={target.font.family} />
            <MetaRow label="Designer" value={target.font.designer ?? 'Not specified'} />
            <MetaRow label="Foundry" value={target.font.foundry ?? 'Not specified'} />
            <MetaRow
              label="Classification"
              value={
                !isCatalog && onUpdateCategory ? (
                  <select
                    value={target.font.category ?? ''}
                    onChange={(e) =>
                      onUpdateCategory(
                        target.font.id,
                        (e.target.value || null) as FontCategory | null
                      )
                    }
                    className="rounded border px-2 py-0.5 text-[12px]"
                    style={{
                      backgroundColor: 'var(--bg)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink)',
                    }}
                  >
                    <option value="">Unclassified</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {getCategoryLabel(c)}
                      </option>
                    ))}
                  </select>
                ) : (
                  getCategoryLabel(target.font.category)
                )
              }
            />
            {isCatalog ? (
              <>
                <MetaRow
                  label="Available Weights"
                  value={target.font.weights.join(', ')}
                />
                <MetaRow label="Styles" value={target.font.styles.join(', ')} />
                <MetaRow label="Variable Font" value={target.font.isVariable ? 'Yes' : 'No'} />
              </>
            ) : (
              <>
                <MetaRow label="Weight" value={getWeightLabel(target.font.weight)} />
                <MetaRow label="Style" value={target.font.style} />
                <MetaRow label="Subfamily" value={target.font.subfamily ?? 'Not specified'} />
                <MetaRow label="Glyph Count" value={target.font.glyphCount ?? 'Not specified'} />
                <MetaRow label="File Size" value={formatBytes(target.font.fileSize)} />
                <MetaRow label="Version" value={target.font.version ?? 'Not specified'} />
              </>
            )}
            <MetaRow
              label="Character Sets"
              value={
                target.font.subsets.length > 0
                  ? target.font.subsets.join(', ')
                  : 'Not specified'
              }
            />
            <MetaRow label="License" value={target.font.license ?? 'Not specified'} />
            <MetaRow label="Source" value={target.font.source ?? 'Not specified'} />
            {!isCatalog && (
              <>
                <MetaRow
                  label="Installation Status"
                  value={
                    target.font.installedRecord ? (
                      <span className="inline-flex items-center gap-1" style={{ color: 'var(--ok)' }}>
                        <CheckCircle2 size={13} />
                        Installed
                      </span>
                    ) : target.font.installable ? (
                      'Not installed'
                    ) : (
                      'Web preview only'
                    )
                  }
                />
                {target.font.installedRecord && (
                  <MetaRow
                    label="Install Location"
                    value={
                      <span className="font-code text-[11px]">
                        {sanitizeDisplayPath(target.font.installedRecord.installedPath, platform)}
                      </span>
                    }
                  />
                )}
              </>
            )}
          </div>

          {/* External verification links */}
          {(licenseUrl || sourceUrl) && (
            <div className="mt-5 flex flex-wrap gap-2">
              {sourceUrl && sourceUrl.startsWith('https://') && (
                <button
                  onClick={() => void window.fontFoundry.openExternalUrl(sourceUrl)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
                >
                  <ExternalLink size={13} />
                  <span>Original Source</span>
                </button>
              )}
              {licenseUrl && licenseUrl.startsWith('https://') && (
                <button
                  onClick={() => void window.fontFoundry.openExternalUrl(licenseUrl)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
                >
                  <ExternalLink size={13} />
                  <span>View License</span>
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
