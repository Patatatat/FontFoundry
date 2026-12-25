import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  detectFormatFromExtension,
  detectFormatFromMagicBytes,
  parseFontBuffer,
} from '../electron/services/fontParser';

const fontsourceDir = path.resolve(process.cwd(), 'node_modules', '@fontsource', 'inter', 'files');

function findFixture(ext: string): { path: string; name: string } {
  const files = fs.readdirSync(fontsourceDir);
  const match = files.find((f) => f.includes('latin-400-normal') && f.endsWith(ext));
  if (!match) throw new Error(`Fixture with extension ${ext} not found in ${fontsourceDir}`);
  return { path: path.join(fontsourceDir, match), name: match };
}

describe('fontParser', () => {
  it('detects supported and unsupported extensions', () => {
    expect(detectFormatFromExtension('Roboto.ttf')).toBe('ttf');
    expect(detectFormatFromExtension('SourceSans.OTF')).toBe('otf');
    expect(detectFormatFromExtension('font.woff')).toBe('woff');
    expect(detectFormatFromExtension('font.woff2')).toBe('woff2');
    expect(detectFormatFromExtension('malware.exe')).toBeNull();
    expect(detectFormatFromExtension('notes.txt')).toBeNull();
  });

  it('detects font magic bytes accurately', () => {
    const ttfBuf = Buffer.from([0x00, 0x01, 0x00, 0x00, 0x00]);
    const otfBuf = Buffer.from('OTTO\x00');
    const woffBuf = Buffer.from('wOFF\x00');
    const woff2Buf = Buffer.from('wOF2\x00');
    const garbageBuf = Buffer.from('NOTAFONT');

    expect(detectFormatFromMagicBytes(ttfBuf)).toBe('ttf');
    expect(detectFormatFromMagicBytes(otfBuf)).toBe('otf');
    expect(detectFormatFromMagicBytes(woffBuf)).toBe('woff');
    expect(detectFormatFromMagicBytes(woff2Buf)).toBe('woff2');
    expect(detectFormatFromMagicBytes(garbageBuf)).toBeNull();
  });

  it('parses a real WOFF font and marks it non-installable web preview only', async () => {
    const fixture = findFixture('.woff');
    const buf = fs.readFileSync(fixture.path);
    const meta = await parseFontBuffer(buf, fixture.name);

    expect(meta.format).toBe('woff');
    expect(meta.installable).toBe(false);
    expect(meta.family.toLowerCase()).toContain('inter');
    expect(meta.weight).toBe(400);
    expect(meta.style).toBe('normal');
    expect(meta.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(meta.glyphCount).toBeGreaterThan(50);
    expect(meta.subsets).toContain('latin');
  });

  it('decompresses and parses a real WOFF2 font accurately', async () => {
    const fixture = findFixture('.woff2');
    const buf = fs.readFileSync(fixture.path);
    const meta = await parseFontBuffer(buf, fixture.name);

    expect(meta.format).toBe('woff2');
    expect(meta.installable).toBe(false);
    expect(meta.family.toLowerCase()).toContain('inter');
    expect(meta.weight).toBe(400);
    expect(meta.glyphCount).toBeGreaterThan(50);
  });

  it('parses a real decompressed TTF/OTF binary and marks it OS installable', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const wawoff2 = require('wawoff2') as { decompress: (b: Uint8Array) => Promise<Uint8Array> };
    const woff2Fixture = findFixture('.woff2');
    const ttfBytes = await wawoff2.decompress(new Uint8Array(fs.readFileSync(woff2Fixture.path)));
    const buf = Buffer.from(ttfBytes);
    const magic = detectFormatFromMagicBytes(buf);
    const ext = magic === 'otf' ? 'otf' : 'ttf';

    const meta = await parseFontBuffer(buf, `Inter-Regular.${ext}`);
    expect(meta.format).toBe(ext);
    expect(meta.installable).toBe(true);
    expect(meta.family.toLowerCase()).toContain('inter');
    expect(meta.fileSize).toBe(buf.byteLength);
  });

  it('rejects empty, unsupported, spoofed, and corrupted files with clear errors', async () => {
    await expect(parseFontBuffer(Buffer.alloc(0), 'empty.ttf')).rejects.toThrow(/empty/i);
    await expect(parseFontBuffer(Buffer.from('hello world'), 'notes.txt')).rejects.toThrow(/unsupported/i);
    await expect(parseFontBuffer(Buffer.from('corrupt bytes here'), 'broken.ttf')).rejects.toThrow(/invalid|corrupted/i);

    // WOFF2 header bytes claiming to be .ttf should be rejected
    const fakeTtf = Buffer.from('wOF2\x00\x01\x00\x00abcdefg');
    await expect(parseFontBuffer(fakeTtf, 'spoofed.ttf')).rejects.toThrow(/does not match/i);

    // Truncated WOFF2 claiming to be valid
    const brokenWoff2 = Buffer.from('wOF2\x00\x01\x00\x00truncated');
    await expect(parseFontBuffer(brokenWoff2, 'broken.woff2')).rejects.toThrow(/decompress/i);
  });

  it('leaves missing metadata fields as null rather than inventing values', async () => {
    // Parse a real font and verify optional fields are either genuine strings or null (never "Unknown Designer")
    const fixture = findFixture('.woff');
    const meta = await parseFontBuffer(fs.readFileSync(fixture.path), fixture.name);
    for (const val of [meta.designer, meta.foundry, meta.license, meta.licenseUrl, meta.version]) {
      if (val !== null) {
        expect(typeof val).toBe('string');
        expect(val.trim().length).toBeGreaterThan(0);
        expect(val.toLowerCase()).not.toContain('unknown');
      }
    }
  });
});
