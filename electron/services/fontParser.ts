import crypto from 'node:crypto';
import path from 'node:path';
import opentype from 'opentype.js';
import type { FontFormat, FontStyle, ParsedFontMetadata } from '../../src/shared/types';
import { isInstallableFormat } from '../../src/shared/fontUtils';

// Dynamic loader for wawoff2 so both CJS and packaged Electron asarUnpack work seamlessly
let wawoff2Module: { decompress: (input: Uint8Array) => Promise<Uint8Array> } | null = null;

async function getWawoff2(): Promise<{ decompress: (input: Uint8Array) => Promise<Uint8Array> }> {
  if (!wawoff2Module) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('wawoff2') as { decompress?: (input: Uint8Array) => Promise<Uint8Array> };
    if (!mod || typeof mod.decompress !== 'function') {
      throw new Error('WOFF2 decompression module is unavailable.');
    }
    wawoff2Module = { decompress: mod.decompress };
  }
  return wawoff2Module;
}

export const SUPPORTED_FONT_EXTENSIONS = ['.ttf', '.otf', '.woff', '.woff2'] as const;

export function detectFormatFromExtension(fileName: string): FontFormat | null {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.ttf') return 'ttf';
  if (ext === '.otf') return 'otf';
  if (ext === '.woff') return 'woff';
  if (ext === '.woff2') return 'woff2';
  return null;
}

export function detectFormatFromMagicBytes(buf: Buffer): FontFormat | null {
  if (buf.length < 4) return null;
  const tag = buf.toString('ascii', 0, 4);
  if (tag === 'wOF2') return 'woff2';
  if (tag === 'wOFF') return 'woff';
  if (tag === 'OTTO') return 'otf';
  const u32 = buf.readUInt32BE(0);
  if (u32 === 0x00010000 || tag === 'true' || tag === 'typ1') return 'ttf';
  return null;
}

function cleanString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.replace(/\0/g, '').trim();
  return trimmed.length > 0 ? trimmed : null;
}

function pickLocalizedName(entry: Record<string, string> | undefined | null): string | null {
  if (!entry || typeof entry !== 'object') return null;
  const en = cleanString(entry.en) ?? cleanString(entry['en-US']);
  if (en) return en;
  for (const val of Object.values(entry)) {
    const cleaned = cleanString(val);
    if (cleaned) return cleaned;
  }
  return null;
}

function detectSubsets(font: opentype.Font): string[] {
  const subsets = new Set<string>();
  const os2 = font.tables?.os2 as Record<string, number> | undefined;

  if (os2) {
    const r1 = os2.ulUnicodeRange1 ?? 0;
    const r2 = os2.ulUnicodeRange2 ?? 0;
    const r3 = os2.ulUnicodeRange3 ?? 0;
    if (r1 & (1 << 0)) subsets.add('latin');
    if (r1 & ((1 << 1) | (1 << 2) | (1 << 3))) subsets.add('latin-ext');
    if (r1 & (1 << 7)) subsets.add('greek');
    if (r1 & (1 << 9)) subsets.add('cyrillic');
    if (r1 & (1 << 11)) subsets.add('hebrew');
    if (r1 & (1 << 13)) subsets.add('arabic');
    if (r1 & (1 << 15)) subsets.add('devanagari');
    if (r1 & (1 << 24)) subsets.add('thai');
    if (r2 & (1 << 16)) subsets.add('cjk');
    if (r2 & (1 << 20)) subsets.add('hangul');
    if (r2 & (1 << 27)) subsets.add('hiragana/katakana');
    if (r3 & (1 << 29)) subsets.add('vietnamese');
  }

  // Fallback inspection using cmap unicode codepoints if OS/2 bits aren't populated
  if (subsets.size === 0) {
    const hasChar = (cp: number): boolean => {
      const idx = font.charToGlyphIndex(String.fromCodePoint(cp));
      return idx > 0;
    };
    if (hasChar(0x41) && hasChar(0x61)) subsets.add('latin');
    if (hasChar(0x00c0) || hasChar(0x0100)) subsets.add('latin-ext');
    if (hasChar(0x0391) || hasChar(0x03b1)) subsets.add('greek');
    if (hasChar(0x0410) || hasChar(0x0430)) subsets.add('cyrillic');
    if (hasChar(0x05d0)) subsets.add('hebrew');
    if (hasChar(0x0627)) subsets.add('arabic');
    if (hasChar(0x0905)) subsets.add('devanagari');
    if (hasChar(0x0e01)) subsets.add('thai');
    if (hasChar(0x1ea0)) subsets.add('vietnamese');
  }

  return Array.from(subsets);
}

function inferWeight(os2Weight: number | undefined, subfamily: string | null): number | null {
  if (typeof os2Weight === 'number' && os2Weight >= 100 && os2Weight <= 1000) {
    return Math.round(os2Weight);
  }
  if (!subfamily) return null;
  const s = subfamily.toLowerCase();
  if (s.includes('thin') || s.includes('hairline')) return 100;
  if (s.includes('extralight') || s.includes('extra light') || s.includes('ultralight')) return 200;
  if (s.includes('light')) return 300;
  if (s.includes('medium')) return 500;
  if (s.includes('semibold') || s.includes('semi bold') || s.includes('demibold')) return 600;
  if (s.includes('extrabold') || s.includes('extra bold') || s.includes('ultrabold')) return 800;
  if (s.includes('black') || s.includes('heavy')) return 900;
  if (s.includes('bold')) return 700;
  if (s.includes('regular') || s.includes('book') || s.includes('normal')) return 400;
  return null;
}

function inferStyle(font: opentype.Font, subfamily: string | null): FontStyle {
  const os2 = font.tables?.os2 as Record<string, number> | undefined;
  const head = font.tables?.head as Record<string, number> | undefined;
  const post = font.tables?.post as Record<string, number> | undefined;

  if (os2 && typeof os2.fsSelection === 'number' && (os2.fsSelection & 0x01 || os2.fsSelection & 0x200)) {
    return 'italic';
  }
  if (head && typeof head.macStyle === 'number' && head.macStyle & 0x02) {
    return 'italic';
  }
  if (post && typeof post.italicAngle === 'number' && Math.abs(post.italicAngle) > 0.5) {
    return 'italic';
  }
  if (subfamily && /\b(italic|oblique|slanted)\b/i.test(subfamily)) {
    return 'italic';
  }
  return 'normal';
}

function toExactArrayBuffer(buf: Buffer | Uint8Array): ArrayBuffer {
  const ab = new ArrayBuffer(buf.byteLength);
  new Uint8Array(ab).set(buf);
  return ab;
}

/**
 * Parses a font buffer strictly and honestly.
 * Missing metadata fields remain `null` — never invented.
 */
export async function parseFontBuffer(buffer: Buffer, fileName: string): Promise<ParsedFontMetadata> {
  if (!buffer || buffer.length === 0) {
    throw new Error('The font file is empty.');
  }

  const extFormat = detectFormatFromExtension(fileName);
  if (!extFormat) {
    const ext = path.extname(fileName) || '(no extension)';
    throw new Error(`Unsupported font format "${ext}". Supported formats: TTF, OTF, WOFF, WOFF2.`);
  }

  const magicFormat = detectFormatFromMagicBytes(buffer);
  if (!magicFormat) {
    throw new Error('Invalid or corrupted font file: unrecognized font header signature.');
  }

  // Allow .ttf/.otf mismatch (some OpenType TTF files carry .otf or vice versa) but reject web/desktop spoofing
  const isWebMismatch = (extFormat === 'woff' || extFormat === 'woff2') && extFormat !== magicFormat;
  const isDesktopClaimingWeb = (extFormat === 'ttf' || extFormat === 'otf') && (magicFormat === 'woff' || magicFormat === 'woff2');
  if (isWebMismatch || isDesktopClaimingWeb) {
    throw new Error(
      `File extension ".${extFormat}" does not match font data signature (${magicFormat.toUpperCase()}).`
    );
  }

  const format: FontFormat = magicFormat === 'woff2' ? 'woff2' : magicFormat === 'woff' ? 'woff' : extFormat;
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  let parseTarget: Buffer | Uint8Array = buffer;
  if (format === 'woff2') {
    try {
      const wawoff2 = await getWawoff2();
      parseTarget = await wawoff2.decompress(new Uint8Array(buffer));
    } catch (err) {
      throw new Error(
        `Failed to decompress WOFF2 font data: ${err instanceof Error ? err.message : 'corrupted stream'}.`
      );
    }
  }

  let font: opentype.Font;
  try {
    font = opentype.parse(toExactArrayBuffer(parseTarget));
  } catch (err) {
    throw new Error(
      `Failed to parse font tables: ${err instanceof Error ? err.message : 'invalid or truncated file'}.`
    );
  }

  const names = (font.names ?? {}) as unknown as Record<string, Record<string, string> | undefined>;
  const family =
    pickLocalizedName(names.preferredFamily) ??
    pickLocalizedName(names.fontFamily) ??
    path.basename(fileName, path.extname(fileName));

  const subfamily =
    pickLocalizedName(names.preferredSubfamily) ?? pickLocalizedName(names.fontSubfamily) ?? null;

  const fullName =
    pickLocalizedName(names.fullName) ??
    (subfamily && subfamily.toLowerCase() !== 'regular' ? `${family} ${subfamily}` : family);

  const designer = pickLocalizedName(names.designer);
  const foundry = pickLocalizedName(names.manufacturer);
  const license = pickLocalizedName(names.license);
  const licenseUrl = pickLocalizedName(names.licenseURL);
  const version = pickLocalizedName(names.version);
  const postScriptName = pickLocalizedName(names.postScriptName);

  const os2 = font.tables?.os2 as Record<string, number> | undefined;
  const weight = inferWeight(os2?.usWeightClass, subfamily);
  const style = inferStyle(font, subfamily);
  const subsets = detectSubsets(font);
  const glyphCount = typeof font.numGlyphs === 'number' && font.numGlyphs > 0 ? font.numGlyphs : null;

  return {
    format,
    installable: isInstallableFormat(format),
    sha256,
    fileSize: buffer.byteLength,
    family,
    fullName,
    subfamily,
    designer,
    foundry,
    weight,
    style,
    subsets,
    glyphCount,
    version,
    license,
    licenseUrl,
    postScriptName,
  };
}
