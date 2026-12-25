import { describe, expect, it } from 'vitest';
import { CURATED_CATALOG } from '../src/shared/catalog';
import {
  filterCatalogFonts,
  formatBytes,
  isInstallableFormat,
  isVerifiedOpenLicense,
  sanitizeDisplayPath,
} from '../src/shared/fontUtils';

describe('fontUtils', () => {
  it('redacts personal usernames across Windows, macOS, and Linux paths', () => {
    expect(
      sanitizeDisplayPath('C:\\Users\\exampleuser\\AppData\\Local\\Microsoft\\Windows\\Fonts\\Inter.ttf', 'win32')
    ).toBe('%LOCALAPPDATA%\\Microsoft\\Windows\\Fonts\\Inter.ttf');

    expect(
      sanitizeDisplayPath('C:\\Users\\exampleuser\\AppData\\Roaming\\FontFoundry\\fontfoundry.sqlite', 'win32')
    ).toBe('%APPDATA%\\FontFoundry\\fontfoundry.sqlite');

    expect(sanitizeDisplayPath('/Users/exampleuser/Library/Fonts/FontFoundry/Inter.otf', 'darwin')).toBe(
      '~/Library/Fonts/FontFoundry/Inter.otf'
    );

    expect(sanitizeDisplayPath('/home/exampleuser/.local/share/fonts/FontFoundry/Inter.ttf', 'linux')).toBe(
      '~/.local/share/fonts/FontFoundry/Inter.ttf'
    );
  });

  it('distinguishes desktop installable formats from web-only formats', () => {
    expect(isInstallableFormat('ttf')).toBe(true);
    expect(isInstallableFormat('otf')).toBe(true);
    expect(isInstallableFormat('woff')).toBe(false);
    expect(isInstallableFormat('woff2')).toBe(false);
  });

  it('validates open-source SPDX licenses accurately', () => {
    expect(isVerifiedOpenLicense('OFL-1.1')).toBe(true);
    expect(isVerifiedOpenLicense('Apache-2.0')).toBe(true);
    expect(isVerifiedOpenLicense('UFL-1.0')).toBe(true);
    expect(isVerifiedOpenLicense('Proprietary')).toBe(false);
    expect(isVerifiedOpenLicense(null)).toBe(false);
  });

  it('filters and sorts the curated catalog cleanly', () => {
    expect(CURATED_CATALOG.length).toBeGreaterThanOrEqual(50);

    const pixelFonts = filterCatalogFonts(CURATED_CATALOG, {
      search: '',
      category: 'all',
      license: 'all',
      tag: 'pixel',
      sort: 'name',
    });
    expect(pixelFonts.length).toBeGreaterThanOrEqual(3);
    expect(pixelFonts.some((f) => f.name === 'Silkscreen')).toBe(true);

    const monoFonts = filterCatalogFonts(CURATED_CATALOG, {
      search: 'jetbrains',
      category: 'monospace',
      license: 'OFL-1.1',
      tag: 'all',
      sort: 'popular',
    });
    expect(monoFonts.map((f) => f.name)).toContain('JetBrains Mono');

    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
  });
});
