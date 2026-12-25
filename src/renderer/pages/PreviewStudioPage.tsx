import React, { useMemo, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Columns2,
  Info,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { getWeightLabel } from '@shared/fontUtils';
import type { CatalogFont, FontRef, LibraryFont } from '@shared/types';
import { useCatalogFontFace, useLibraryFontFace } from '../hooks/useFontLoader';

interface PreviewStudioPageProps {
  catalog: CatalogFont[];
  libraryFonts: LibraryFont[];
  selectedRef: FontRef | null;
  offlineMode: boolean;
  defaultPreviewText: string;
  onSelectRef: (ref: FontRef) => void;
  onAddCompare: (ref: FontRef) => void;
  onInspectRef: (ref: FontRef) => void;
}

const PRESETS: Array<{ label: string; text: string }> = [
  { label: 'Pangram', text: 'Sphinx of black quartz, judge my vow.' },
  {
    label: 'Editorial',
    text: 'Typography is the craft of endowing human language with a durable visual form.',
  },
  {
    label: 'UI Copy',
    text: 'Save changes · Publish release v1.0.0 · 42 fonts installed locally',
  },
  {
    label: 'Code',
    text: 'const foundry = (glyphs: number) => glyphs >= 256 ? "complete" : "subset";',
  },
  {
    label: 'Alphabet',
    text: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ\nabcdefghijklmnopqrstuvwxyz\n0123456789 !@#$%&*()',
  },
];

const COLOR_SWATCHES: Array<{ label: string; fg: string; bg: string }> = [
  { label: 'Paper', fg: '#141413', bg: '#FFFFFF' },
  { label: 'Archival', fg: '#1E1D1B', bg: '#F4F1EA' },
  { label: 'Ink', fg: '#F7F6F3', bg: '#141413' },
  { label: 'Slate', fg: '#E6EDF3', bg: '#0D1117' },
  { label: 'Vermilion', fg: '#FFFFFF', bg: '#C8553D' },
  { label: 'Forest', fg: '#F2F5F0', bg: '#1D3329' },
];

const WATERFALL_SIZES = [72, 54, 42, 32, 24, 18, 14, 12];

const GLYPH_SET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?-—–()[]{}&@#%$€£¥/*+=<>^~';

const StackFontRow: React.FC<{
  fontRef: FontRef;
  catalog: CatalogFont[];
  libraryFonts: LibraryFont[];
  offlineMode: boolean;
  text: string;
  size: number;
  weight: number;
  italic: boolean;
  letterSpacing: number;
  lineHeight: number;
  textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  textAlign: 'left' | 'center' | 'right';
  fg: string;
  onRemove: () => void;
}> = ({
  fontRef,
  catalog,
  libraryFonts,
  offlineMode,
  text,
  size,
  weight,
  italic,
  letterSpacing,
  lineHeight,
  textTransform,
  textAlign,
  fg,
  onRemove,
}) => {
  const cFont = fontRef.type === 'catalog' ? catalog.find((f) => f.id === fontRef.id) ?? null : null;
  const lFont = fontRef.type === 'library' ? libraryFonts.find((f) => f.id === fontRef.id) ?? null : null;
  const cLoaded = useCatalogFontFace(cFont, offlineMode);
  const lFamily = useLibraryFontFace(lFont);
  const name = cFont?.name ?? lFont?.name ?? 'Unknown';
  const cssFamily = cFont
    ? cLoaded
      ? `"${cFont.googleFontsFamily}", sans-serif`
      : 'inherit'
    : lFamily
      ? `"${lFamily}", sans-serif`
      : 'inherit';

  return (
    <div
      className="border-b py-6 last:border-b-0"
      style={{ borderColor: 'rgba(128,128,128,0.22)' }}
    >
      <div className="mb-2 flex items-center justify-between text-[11px] opacity-70" style={{ color: fg }}>
        <span className="font-semibold uppercase tracking-wider">{name}</span>
        <button onClick={onRemove} className="cursor-pointer opacity-70 hover:opacity-100" title="Remove from stack">
          <Trash2 size={13} />
        </button>
      </div>
      <div
        className="whitespace-pre-wrap break-words"
        style={{
          fontFamily: cssFamily,
          fontSize: `${size}px`,
          fontWeight: cFont ? (cFont.weights.includes(weight) ? weight : cFont.weights[0]) : lFont?.weight ?? 400,
          fontStyle: italic ? 'italic' : 'normal',
          letterSpacing: `${letterSpacing}em`,
          lineHeight,
          textTransform,
          textAlign,
          color: fg,
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const PreviewStudioPage: React.FC<PreviewStudioPageProps> = ({
  catalog,
  libraryFonts,
  selectedRef,
  offlineMode,
  defaultPreviewText,
  onSelectRef,
  onAddCompare,
  onInspectRef,
}) => {
  const effectiveRef: FontRef = selectedRef ?? (catalog[0] ? { type: 'catalog', id: catalog[0].id } : { type: 'library', id: libraryFonts[0]?.id ?? '' });

  const [mode, setMode] = useState<'specimen' | 'waterfall' | 'stack' | 'glyphs'>('specimen');
  const [text, setText] = useState(defaultPreviewText);
  const [size, setSize] = useState(56);
  const [weight, setWeight] = useState(400);
  const [italic, setItalic] = useState(false);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [lineHeight, setLineHeight] = useState(1.2);
  const [textTransform, setTextTransform] = useState<'none' | 'uppercase' | 'lowercase' | 'capitalize'>('none');
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [fg, setFg] = useState('#141413');
  const [bg, setBg] = useState('#FFFFFF');
  const [stackRefs, setStackRefs] = useState<FontRef[]>([
    { type: 'catalog', id: 'fraunces' },
    { type: 'catalog', id: 'inter' },
    { type: 'catalog', id: 'jetbrains-mono' },
  ]);

  const catalogFont = useMemo(
    () => (effectiveRef.type === 'catalog' ? catalog.find((f) => f.id === effectiveRef.id) ?? null : null),
    [catalog, effectiveRef]
  );
  const libraryFont = useMemo(
    () => (effectiveRef.type === 'library' ? libraryFonts.find((f) => f.id === effectiveRef.id) ?? null : null),
    [libraryFonts, effectiveRef]
  );

  const catalogLoaded = useCatalogFontFace(catalogFont, offlineMode);
  const libraryFamily = useLibraryFontFace(libraryFont);

  const cssFamily = catalogFont
    ? catalogLoaded
      ? `"${catalogFont.googleFontsFamily}", sans-serif`
      : 'inherit'
    : libraryFamily
      ? `"${libraryFamily}", sans-serif`
      : 'inherit';

  const availableWeights = catalogFont?.weights ?? (libraryFont?.weight ? [libraryFont.weight] : [400]);
  const activeWeight = availableWeights.includes(weight) ? weight : availableWeights[0] ?? 400;
  const activeName = catalogFont?.name ?? libraryFont?.name ?? 'Select a font';
  const supportsItalic = catalogFont ? catalogFont.styles.includes('italic') : true;

  const handleSelectChange = (encoded: string) => {
    const [type, ...rest] = encoded.split(':');
    const id = rest.join(':');
    onSelectRef({ type: type === 'library' ? 'library' : 'catalog', id });
  };

  const resetControls = () => {
    setSize(56);
    setWeight(400);
    setItalic(false);
    setLetterSpacing(0);
    setLineHeight(1.2);
    setTextTransform('none');
    setTextAlign('left');
    setFg('#141413');
    setBg('#FFFFFF');
  };

  return (
    <div className="ff-fade-in flex h-full overflow-hidden">
      {/* Main canvas */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header
          className="flex flex-wrap items-center justify-between gap-3 border-b px-7 py-4"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-3">
            <h1 className="font-editorial text-[24px] font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
              Preview Studio
            </h1>
            <select
              value={`${effectiveRef.type}:${effectiveRef.id}`}
              onChange={(e) => handleSelectChange(e.target.value)}
              className="rounded-lg border px-3 py-1.5 text-[13px] font-medium outline-none"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border)',
                color: 'var(--ink)',
              }}
            >
              {libraryFonts.length > 0 && (
                <optgroup label="My Library">
                  {libraryFonts.map((f) => (
                    <option key={f.id} value={`library:${f.id}`}>
                      {f.name} ({f.format.toUpperCase()})
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Open-License Catalog">
                {catalog.map((f) => (
                  <option key={f.id} value={`catalog:${f.id}`}>
                    {f.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border p-0.5" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border)' }}>
              {(
                [
                  ['specimen', 'Specimen'],
                  ['waterfall', 'Waterfall'],
                  ['stack', 'Multi-Font'],
                  ['glyphs', 'Glyphs'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className="cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors"
                  style={{
                    backgroundColor: mode === m ? 'var(--bg-elevated)' : 'transparent',
                    color: mode === m ? 'var(--ink)' : 'var(--ink-secondary)',
                    boxShadow: mode === m ? 'var(--shadow-sm)' : 'none',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              onClick={() => onAddCompare(effectiveRef)}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
            >
              <Columns2 size={14} />
              <span>Compare</span>
            </button>
            <button
              onClick={() => onInspectRef(effectiveRef)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
              title="Font info"
            >
              <Info size={15} />
            </button>
          </div>
        </header>

        {/* Live canvas */}
        <div className="flex-1 overflow-y-auto p-7" style={{ backgroundColor: 'var(--bg)' }}>
          {/* Quick text presets */}
          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => setText(p.text)}
                className="cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium transition-colors"
                style={{
                  backgroundColor: text === p.text ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                  borderColor: text === p.text ? 'var(--accent)' : 'var(--border)',
                  color: text === p.text ? 'var(--accent)' : 'var(--ink-secondary)',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div
            className="min-h-[460px] rounded-2xl border p-8 transition-colors"
            style={{
              backgroundColor: bg,
              borderColor: 'var(--border)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            {mode === 'specimen' && (
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={5}
                className="h-full min-h-[380px] w-full resize-none border-none bg-transparent outline-none"
                style={{
                  fontFamily: cssFamily,
                  fontSize: `${size}px`,
                  fontWeight: activeWeight,
                  fontStyle: italic ? 'italic' : 'normal',
                  letterSpacing: `${letterSpacing}em`,
                  lineHeight,
                  textTransform,
                  textAlign,
                  color: fg,
                }}
                placeholder="Type anything to preview…"
              />
            )}

            {mode === 'waterfall' && (
              <div className="space-y-5">
                <div className="mb-2 text-[12px] font-medium opacity-60" style={{ color: fg }}>
                  Type Scale — {activeName} ({getWeightLabel(activeWeight)})
                </div>
                {WATERFALL_SIZES.map((sz) => (
                  <div
                    key={sz}
                    className="flex items-baseline gap-5 border-b pb-4"
                    style={{ borderColor: 'rgba(128,128,128,0.2)' }}
                  >
                    <span
                      className="font-code w-12 shrink-0 text-[11px] opacity-55"
                      style={{ color: fg }}
                    >
                      {sz}px
                    </span>
                    <div
                      className="flex-1 break-words"
                      style={{
                        fontFamily: cssFamily,
                        fontSize: `${sz}px`,
                        fontWeight: activeWeight,
                        fontStyle: italic ? 'italic' : 'normal',
                        letterSpacing: `${letterSpacing}em`,
                        lineHeight,
                        textTransform,
                        color: fg,
                      }}
                    >
                      {text.split('\n')[0] || 'Sphinx of black quartz, judge my vow.'}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {mode === 'stack' && (
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-medium opacity-70" style={{ color: fg }}>
                    Simultaneous Multi-Font Stack ({stackRefs.length})
                  </span>
                  <button
                    onClick={() => {
                      const next = catalog.find(
                        (f) => !stackRefs.some((r) => r.type === 'catalog' && r.id === f.id)
                      );
                      if (next) setStackRefs((prev) => [...prev, { type: 'catalog', id: next.id }]);
                    }}
                    className="flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium"
                    style={{ color: fg, borderColor: 'rgba(128,128,128,0.35)' }}
                  >
                    <Plus size={12} />
                    <span>Add Font</span>
                  </button>
                </div>
                {stackRefs.map((sRef, i) => (
                  <StackFontRow
                    key={`${sRef.type}-${sRef.id}-${i}`}
                    fontRef={sRef}
                    catalog={catalog}
                    libraryFonts={libraryFonts}
                    offlineMode={offlineMode}
                    text={text}
                    size={size}
                    weight={weight}
                    italic={italic}
                    letterSpacing={letterSpacing}
                    lineHeight={lineHeight}
                    textTransform={textTransform}
                    textAlign={textAlign}
                    fg={fg}
                    onRemove={() => setStackRefs((prev) => prev.filter((_, idx) => idx !== i))}
                  />
                ))}
              </div>
            )}

            {mode === 'glyphs' && (
              <div>
                <div className="mb-4 text-[12px] font-medium opacity-60" style={{ color: fg }}>
                  Character Set Preview — {activeName}
                </div>
                <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-10">
                  {Array.from(GLYPH_SET).map((ch, idx) => (
                    <div
                      key={`${ch}-${idx}`}
                      className="flex aspect-square items-center justify-center rounded-lg border text-[26px]"
                      style={{
                        fontFamily: cssFamily,
                        fontWeight: activeWeight,
                        fontStyle: italic ? 'italic' : 'normal',
                        color: fg,
                        borderColor: 'rgba(128,128,128,0.22)',
                      }}
                    >
                      {ch}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Inspector / Typography Controls */}
      <aside
        className="w-[290px] shrink-0 overflow-y-auto border-l p-5"
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center justify-between pb-4">
          <h2 className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
            Controls
          </h2>
          <button
            onClick={resetControls}
            className="flex cursor-pointer items-center gap-1 text-[11px] font-medium"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        </div>

        <div className="space-y-5">
          {/* Font Size */}
          <div>
            <div className="mb-1.5 flex justify-between text-[12px]">
              <span style={{ color: 'var(--ink-secondary)' }}>Font Size</span>
              <span className="font-code font-medium tabular-nums" style={{ color: 'var(--ink)' }}>
                {size}px
              </span>
            </div>
            <input
              type="range"
              min={12}
              max={148}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="ff-slider w-full"
            />
          </div>

          {/* Letter Spacing */}
          <div>
            <div className="mb-1.5 flex justify-between text-[12px]">
              <span style={{ color: 'var(--ink-secondary)' }}>Letter Spacing</span>
              <span className="font-code font-medium tabular-nums" style={{ color: 'var(--ink)' }}>
                {letterSpacing.toFixed(2)}em
              </span>
            </div>
            <input
              type="range"
              min={-0.1}
              max={0.4}
              step={0.01}
              value={letterSpacing}
              onChange={(e) => setLetterSpacing(Number(e.target.value))}
              className="ff-slider w-full"
            />
          </div>

          {/* Line Height */}
          <div>
            <div className="mb-1.5 flex justify-between text-[12px]">
              <span style={{ color: 'var(--ink-secondary)' }}>Line Height</span>
              <span className="font-code font-medium tabular-nums" style={{ color: 'var(--ink)' }}>
                {lineHeight.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.85}
              max={2.4}
              step={0.05}
              value={lineHeight}
              onChange={(e) => setLineHeight(Number(e.target.value))}
              className="ff-slider w-full"
            />
          </div>

          {/* Weight */}
          <div>
            <div className="mb-2 text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              Weight
            </div>
            <div className="flex flex-wrap gap-1.5">
              {availableWeights.map((w) => (
                <button
                  key={w}
                  onClick={() => setWeight(w)}
                  className="cursor-pointer rounded-md border px-2.5 py-1 text-[12px] font-medium tabular-nums"
                  style={{
                    backgroundColor: activeWeight === w ? 'var(--ink)' : 'var(--bg)',
                    borderColor: activeWeight === w ? 'var(--ink)' : 'var(--border)',
                    color: activeWeight === w ? 'var(--bg)' : 'var(--ink-secondary)',
                  }}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* Style */}
          <div>
            <div className="mb-2 text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              Style
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setItalic(false)}
                className="cursor-pointer rounded-md border py-1.5 text-[12px] font-medium"
                style={{
                  backgroundColor: !italic ? 'var(--ink)' : 'var(--bg)',
                  borderColor: !italic ? 'var(--ink)' : 'var(--border)',
                  color: !italic ? 'var(--bg)' : 'var(--ink-secondary)',
                }}
              >
                Normal
              </button>
              <button
                onClick={() => setItalic(true)}
                disabled={!supportsItalic}
                className="cursor-pointer rounded-md border py-1.5 text-[12px] font-medium italic disabled:opacity-40"
                style={{
                  backgroundColor: italic ? 'var(--ink)' : 'var(--bg)',
                  borderColor: italic ? 'var(--ink)' : 'var(--border)',
                  color: italic ? 'var(--bg)' : 'var(--ink-secondary)',
                }}
              >
                Italic
              </button>
            </div>
          </div>

          {/* Case Transform */}
          <div>
            <div className="mb-2 text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              Letter Case
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['none', 'Normal'],
                  ['uppercase', 'UPPER'],
                  ['lowercase', 'lower'],
                  ['capitalize', 'Title'],
                ] as const
              ).map(([c, label]) => (
                <button
                  key={c}
                  onClick={() => setTextTransform(c)}
                  className="cursor-pointer rounded-md border py-1.5 text-[12px] font-medium"
                  style={{
                    backgroundColor: textTransform === c ? 'var(--accent-soft)' : 'var(--bg)',
                    borderColor: textTransform === c ? 'var(--accent)' : 'var(--border)',
                    color: textTransform === c ? 'var(--accent)' : 'var(--ink-secondary)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Alignment */}
          <div>
            <div className="mb-2 text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              Alignment
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['left', AlignLeft],
                  ['center', AlignCenter],
                  ['right', AlignRight],
                ] as const
              ).map(([a, Icon]) => (
                <button
                  key={a}
                  onClick={() => setTextAlign(a)}
                  className="flex cursor-pointer items-center justify-center rounded-md border py-1.5"
                  style={{
                    backgroundColor: textAlign === a ? 'var(--accent-soft)' : 'var(--bg)',
                    borderColor: textAlign === a ? 'var(--accent)' : 'var(--border)',
                    color: textAlign === a ? 'var(--accent)' : 'var(--ink-secondary)',
                  }}
                >
                  <Icon size={15} />
                </button>
              ))}
            </div>
          </div>

          {/* Colors */}
          <div className="border-t pt-4" style={{ borderColor: 'var(--border)' }}>
            <div className="mb-2.5 text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              Ink &amp; Paper
            </div>
            <div className="mb-3 grid grid-cols-2 gap-2.5">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px]" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                <input
                  type="color"
                  value={fg}
                  onChange={(e) => setFg(e.target.value)}
                  className="h-5 w-5 cursor-pointer rounded border-none bg-transparent"
                />
                <span className="font-code" style={{ color: 'var(--ink)' }}>{fg.toUpperCase()}</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px]" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                <input
                  type="color"
                  value={bg}
                  onChange={(e) => setBg(e.target.value)}
                  className="h-5 w-5 cursor-pointer rounded border-none bg-transparent"
                />
                <span className="font-code" style={{ color: 'var(--ink)' }}>{bg.toUpperCase()}</span>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw.label}
                  onClick={() => {
                    setFg(sw.fg);
                    setBg(sw.bg);
                  }}
                  className="cursor-pointer rounded-md border py-1.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: sw.bg,
                    color: sw.fg,
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  {sw.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
