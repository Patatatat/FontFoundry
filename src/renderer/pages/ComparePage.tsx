import React, { useState } from 'react';
import { Columns2, Plus, Rows3, X } from 'lucide-react';
import { getCategoryLabel } from '@shared/fontUtils';
import type { CatalogFont, FontRef, LibraryFont } from '@shared/types';
import { useCatalogFontFace, useLibraryFontFace } from '../hooks/useFontLoader';

interface ComparePageProps {
  catalog: CatalogFont[];
  libraryFonts: LibraryFont[];
  compareRefs: FontRef[];
  offlineMode: boolean;
  defaultPreviewText: string;
  onAddCompare: (ref: FontRef) => void;
  onRemoveCompare: (index: number) => void;
  onReplaceCompare: (index: number, ref: FontRef) => void;
}

const CompareSlot: React.FC<{
  fontRef: FontRef;
  catalog: CatalogFont[];
  libraryFonts: LibraryFont[];
  offlineMode: boolean;
  previewText: string;
  fontSize: number;
  letterSpacing: number;
  lineHeight: number;
  onReplace: (ref: FontRef) => void;
  onRemove: () => void;
}> = ({
  fontRef,
  catalog,
  libraryFonts,
  offlineMode,
  previewText,
  fontSize,
  letterSpacing,
  lineHeight,
  onReplace,
  onRemove,
}) => {
  const cFont = fontRef.type === 'catalog' ? catalog.find((f) => f.id === fontRef.id) ?? null : null;
  const lFont = fontRef.type === 'library' ? libraryFonts.find((f) => f.id === fontRef.id) ?? null : null;
  const cLoaded = useCatalogFontFace(cFont, offlineMode);
  const lFamily = useLibraryFontFace(lFont);

  const weights = cFont?.weights ?? (lFont?.weight ? [lFont.weight] : [400]);
  const [weight, setWeight] = useState(weights.includes(400) ? 400 : weights[0] ?? 400);
  const [italic, setItalic] = useState(lFont?.style === 'italic');

  const activeWeight = weights.includes(weight) ? weight : weights[0] ?? 400;
  const cssFamily = cFont
    ? cLoaded
      ? `"${cFont.googleFontsFamily}", sans-serif`
      : 'inherit'
    : lFamily
      ? `"${lFamily}", sans-serif`
      : 'inherit';

  const supportsItalic = cFont ? cFont.styles.includes('italic') : true;

  return (
    <div
      className="flex flex-col rounded-xl border"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {/* Slot header */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
        style={{ borderColor: 'var(--border)' }}
      >
        <select
          value={`${fontRef.type}:${fontRef.id}`}
          onChange={(e) => {
            const [type, ...rest] = e.target.value.split(':');
            onReplace({ type: type === 'library' ? 'library' : 'catalog', id: rest.join(':') });
          }}
          className="max-w-[210px] rounded-md border px-2 py-1 text-[13px] font-semibold outline-none"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--border)',
            color: 'var(--ink)',
          }}
        >
          {libraryFonts.length > 0 && (
            <optgroup label="My Library">
              {libraryFonts.map((f) => (
                <option key={f.id} value={`library:${f.id}`}>
                  {f.name}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Catalog">
            {catalog.map((f) => (
              <option key={f.id} value={`catalog:${f.id}`}>
                {f.name}
              </option>
            ))}
          </optgroup>
        </select>

        <div className="flex items-center gap-1.5">
          <select
            value={activeWeight}
            onChange={(e) => setWeight(Number(e.target.value))}
            className="rounded-md border px-2 py-1 text-[11px] font-medium"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
          >
            {weights.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
          <button
            onClick={() => setItalic((v) => !v)}
            disabled={!supportsItalic}
            className="cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium italic disabled:opacity-40"
            style={{
              backgroundColor: italic ? 'var(--accent-soft)' : 'var(--bg)',
              borderColor: italic ? 'var(--accent)' : 'var(--border)',
              color: italic ? 'var(--accent)' : 'var(--ink-secondary)',
            }}
          >
            I
          </button>
          <button
            onClick={onRemove}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
            title="Remove from comparison"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="flex-1 p-5">
        <div
          className="break-words whitespace-pre-wrap"
          style={{
            fontFamily: cssFamily,
            fontSize: `${fontSize}px`,
            fontWeight: activeWeight,
            fontStyle: italic ? 'italic' : 'normal',
            letterSpacing: `${letterSpacing}em`,
            lineHeight,
            color: 'var(--ink)',
          }}
        >
          {previewText}
        </div>
      </div>

      {/* Compact meta footer */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-[11px]"
        style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
      >
        <span>{getCategoryLabel(cFont?.category ?? lFont?.category)}</span>
        <span>{cFont?.license ?? lFont?.license ?? 'License not specified'}</span>
      </div>
    </div>
  );
};

export const ComparePage: React.FC<ComparePageProps> = ({
  catalog,
  libraryFonts,
  compareRefs,
  offlineMode,
  defaultPreviewText,
  onAddCompare,
  onRemoveCompare,
  onReplaceCompare,
}) => {
  const [previewText, setPreviewText] = useState(defaultPreviewText);
  const [fontSize, setFontSize] = useState(34);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [lineHeight, setLineHeight] = useState(1.25);
  const [viewMode, setViewMode] = useState<'side-by-side' | 'stacked'>('side-by-side');

  const handleAddSlot = () => {
    const next = catalog.find(
      (f) => !compareRefs.some((r) => r.type === 'catalog' && r.id === f.id)
    );
    if (next) onAddCompare({ type: 'catalog', id: next.id });
  };

  const resolvedSlots = compareRefs.map((ref) => {
    if (ref.type === 'catalog') {
      const f = catalog.find((x) => x.id === ref.id);
      return {
        name: f?.name ?? 'Unknown',
        category: getCategoryLabel(f?.category),
        foundry: f?.foundry ?? f?.designer ?? 'Not specified',
        weights: f ? f.weights.join(', ') : '—',
        styles: f ? f.styles.join(', ') : '—',
        subsets: f ? f.subsets.join(', ') : '—',
        license: f?.license ?? 'Not specified',
        source: f?.source ?? 'Not specified',
      };
    }
    const f = libraryFonts.find((x) => x.id === ref.id);
    return {
      name: f?.name ?? 'Unknown',
      category: getCategoryLabel(f?.category),
      foundry: f?.foundry ?? f?.designer ?? 'Not specified',
      weights: f?.weight ? String(f.weight) : 'Not specified',
      styles: f?.style ?? 'normal',
      subsets: f && f.subsets.length > 0 ? f.subsets.join(', ') : 'Not specified',
      license: f?.license ?? 'Not specified',
      source: f?.source ?? 'Local Import',
    };
  });

  return (
    <div className="ff-fade-in flex h-full flex-col overflow-hidden">
      <header
        className="border-b px-8 pt-6 pb-5"
        style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-editorial text-[30px] font-semibold tracking-tight leading-none" style={{ color: 'var(--ink)' }}>
              Compare
            </h1>
            <p className="mt-1.5 text-[13px]" style={{ color: 'var(--ink-secondary)' }}>
              Evaluate up to 4 typefaces side by side with synchronized text and spacing controls.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex overflow-hidden rounded-lg border" style={{ borderColor: 'var(--border)' }}>
              <button
                onClick={() => setViewMode('side-by-side')}
                className="flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium"
                style={{
                  backgroundColor: viewMode === 'side-by-side' ? 'var(--bg-subtle)' : 'var(--bg-elevated)',
                  color: viewMode === 'side-by-side' ? 'var(--ink)' : 'var(--ink-muted)',
                }}
              >
                <Columns2 size={14} />
                <span>Side by Side</span>
              </button>
              <button
                onClick={() => setViewMode('stacked')}
                className="flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium"
                style={{
                  backgroundColor: viewMode === 'stacked' ? 'var(--bg-subtle)' : 'var(--bg-elevated)',
                  color: viewMode === 'stacked' ? 'var(--ink)' : 'var(--ink-muted)',
                }}
              >
                <Rows3 size={14} />
                <span>Stacked</span>
              </button>
            </div>

            <button
              onClick={handleAddSlot}
              disabled={compareRefs.length >= 4}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12px] font-medium text-white disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Plus size={14} />
              <span>Add Font</span>
            </button>
          </div>
        </div>

        {/* Synced controls */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <input
            value={previewText}
            onChange={(e) => setPreviewText(e.target.value)}
            placeholder="Shared preview text…"
            className="min-w-[240px] flex-1 rounded-lg border px-3 py-2 text-[13px] outline-none"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          />
          <div className="flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px]" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <span style={{ color: 'var(--ink-muted)' }}>Size</span>
            <input type="range" min={14} max={76} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="ff-slider w-20" />
            <span className="font-code w-8 text-right tabular-nums" style={{ color: 'var(--ink)' }}>{fontSize}</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px]" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <span style={{ color: 'var(--ink-muted)' }}>Track</span>
            <input type="range" min={-0.08} max={0.3} step={0.01} value={letterSpacing} onChange={(e) => setLetterSpacing(Number(e.target.value))} className="ff-slider w-16" />
            <span className="font-code w-10 text-right tabular-nums" style={{ color: 'var(--ink)' }}>{letterSpacing.toFixed(2)}</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px]" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <span style={{ color: 'var(--ink-muted)' }}>Lead</span>
            <input type="range" min={0.9} max={2.2} step={0.05} value={lineHeight} onChange={(e) => setLineHeight(Number(e.target.value))} className="ff-slider w-16" />
            <span className="font-code w-8 text-right tabular-nums" style={{ color: 'var(--ink)' }}>{lineHeight.toFixed(2)}</span>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        {compareRefs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-20 text-center" style={{ borderColor: 'var(--border-strong)' }}>
            <Columns2 size={32} style={{ color: 'var(--ink-muted)' }} />
            <p className="mt-3 text-[15px] font-medium" style={{ color: 'var(--ink)' }}>
              No fonts selected for comparison
            </p>
            <p className="mt-1 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
              Click “Add Font” above or select Compare on any font in Discover or My Library.
            </p>
            <button
              onClick={handleAddSlot}
              className="mt-4 cursor-pointer rounded-lg px-4 py-2 text-[13px] font-medium text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Add Fonts
            </button>
          </div>
        ) : (
          <>
            <div
              className={
                viewMode === 'side-by-side'
                  ? `grid gap-4 ${
                      compareRefs.length === 1
                        ? 'grid-cols-1'
                        : compareRefs.length === 2
                          ? 'grid-cols-1 lg:grid-cols-2'
                          : compareRefs.length === 3
                            ? 'grid-cols-1 lg:grid-cols-3'
                            : 'grid-cols-1 md:grid-cols-2'
                    }`
                  : 'flex flex-col gap-4'
              }
            >
              {compareRefs.map((ref, idx) => (
                <CompareSlot
                  key={`${ref.type}-${ref.id}-${idx}`}
                  fontRef={ref}
                  catalog={catalog}
                  libraryFonts={libraryFonts}
                  offlineMode={offlineMode}
                  previewText={previewText}
                  fontSize={fontSize}
                  letterSpacing={letterSpacing}
                  lineHeight={lineHeight}
                  onReplace={(newRef) => onReplaceCompare(idx, newRef)}
                  onRemove={() => onRemoveCompare(idx)}
                />
              ))}
            </div>

            {/* Metadata comparison matrix */}
            <div
              className="mt-8 overflow-x-auto rounded-xl border"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
            >
              <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-subtle)' }}>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                      Property
                    </th>
                    {resolvedSlots.map((s, idx) => (
                      <th key={idx} className="px-4 py-3 font-semibold" style={{ color: 'var(--ink)' }}>
                        {s.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      ['Category', 'category'],
                      ['Foundry / Designer', 'foundry'],
                      ['Weights', 'weights'],
                      ['Styles', 'styles'],
                      ['Character Sets', 'subsets'],
                      ['License', 'license'],
                      ['Source', 'source'],
                    ] as const
                  ).map(([label, key]) => (
                    <tr key={key} className="border-t" style={{ borderColor: 'var(--border)' }}>
                      <td className="px-4 py-2.5 text-[12px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                        {label}
                      </td>
                      {resolvedSlots.map((s, idx) => (
                        <td key={idx} className="px-4 py-2.5 text-[12px]" style={{ color: 'var(--ink)' }}>
                          {s[key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
