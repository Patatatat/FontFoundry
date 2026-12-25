import type { CatalogFont, FontCategory, FontFormat, LibraryFont } from './types';

export const WEIGHT_LABELS: Record<number, string> = {
  100: 'Thin',
  200: 'Extra Light',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'Semi Bold',
  700: 'Bold',
  800: 'Extra Bold',
  900: 'Black',
};

export function getWeightLabel(weight: number | null | undefined): string {
  if (!weight) return 'Not specified';
  const rounded = Math.round(weight / 100) * 100;
  const label = WEIGHT_LABELS[rounded];
  return label ? `${weight} ${label}` : String(weight);
}

export function getCategoryLabel(category: FontCategory | null | undefined): string {
  switch (category) {
    case 'sans-serif':
      return 'Sans Serif';
    case 'serif':
      return 'Serif';
    case 'display':
      return 'Display';
    case 'monospace':
      return 'Monospace';
    case 'handwriting':
      return 'Handwriting';
    default:
      return 'Unclassified';
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isInstallableFormat(format: FontFormat | string): boolean {
  const lower = format.toLowerCase().replace(/^\./, '');
  return lower === 'ttf' || lower === 'otf';
}

/**
 * Redacts personal OS usernames and home directory roots before displaying
 * paths in the UI, logs, exports, or screenshots.
 */
export function sanitizeDisplayPath(rawPath: string | null | undefined, platform?: string): string {
  if (!rawPath) return 'Not specified';
  const isWin = platform === 'win32' || /^[a-zA-Z]:\\/.test(rawPath);

  if (isWin) {
    let sanitized = rawPath;
    sanitized = sanitized.replace(/^[a-zA-Z]:\\Users\\[^\\]+\\AppData\\Local/i, '%LOCALAPPDATA%');
    sanitized = sanitized.replace(/^[a-zA-Z]:\\Users\\[^\\]+\\AppData\\Roaming/i, '%APPDATA%');
    sanitized = sanitized.replace(/^[a-zA-Z]:\\Users\\[^\\]+/i, '%USERPROFILE%');
    return sanitized;
  }

  let sanitized = rawPath;
  sanitized = sanitized.replace(/^\/Users\/[^/]+/, '~');
  sanitized = sanitized.replace(/^\/home\/[^/]+/, '~');
  return sanitized;
}

export interface CatalogFilterOptions {
  search: string;
  category: FontCategory | 'all';
  license: string;
  tag: string;
  favoritesOnly?: boolean;
  favoriteIds?: Set<string>;
  sort: 'popular' | 'name' | 'weights';
}

export function filterCatalogFonts(fonts: CatalogFont[], options: CatalogFilterOptions): CatalogFont[] {
  const q = options.search.trim().toLowerCase();
  const filtered = fonts.filter((font) => {
    if (options.category !== 'all' && font.category !== options.category) return false;
    if (options.license !== 'all' && font.license !== options.license) return false;
    if (options.tag !== 'all' && !font.tags.includes(options.tag)) return false;
    if (options.favoritesOnly && options.favoriteIds && !options.favoriteIds.has(font.id)) return false;
    if (!q) return true;
    return (
      font.name.toLowerCase().includes(q) ||
      font.family.toLowerCase().includes(q) ||
      font.category.toLowerCase().includes(q) ||
      (font.designer?.toLowerCase().includes(q) ?? false) ||
      (font.foundry?.toLowerCase().includes(q) ?? false) ||
      font.tags.some((t) => t.toLowerCase().includes(q)) ||
      font.license.toLowerCase().includes(q)
    );
  });

  if (options.sort === 'name') {
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }
  if (options.sort === 'weights') {
    return [...filtered].sort((a, b) => b.weights.length - a.weights.length || a.name.localeCompare(b.name));
  }
  return filtered;
}

export interface LibraryFilterOptions {
  search: string;
  category: FontCategory | 'all';
  format: FontFormat | 'all';
  style: 'all' | 'normal' | 'italic';
  weight: number | 'all';
  installability: 'all' | 'installable' | 'web-only' | 'installed';
  favoritesOnly: boolean;
}

export function filterLibraryFonts(fonts: LibraryFont[], options: LibraryFilterOptions): LibraryFont[] {
  const q = options.search.trim().toLowerCase();
  return fonts.filter((font) => {
    if (options.favoritesOnly && !font.isFavorite) return false;
    if (options.category !== 'all' && font.category !== options.category) return false;
    if (options.format !== 'all' && font.format !== options.format) return false;
    if (options.style !== 'all' && font.style !== options.style) return false;
    if (options.weight !== 'all' && font.weight !== options.weight) return false;
    if (options.installability === 'installable' && !font.installable) return false;
    if (options.installability === 'web-only' && font.installable) return false;
    if (options.installability === 'installed' && !font.installedRecord) return false;
    if (!q) return true;
    return (
      font.name.toLowerCase().includes(q) ||
      font.family.toLowerCase().includes(q) ||
      font.fileName.toLowerCase().includes(q) ||
      (font.designer?.toLowerCase().includes(q) ?? false) ||
      (font.foundry?.toLowerCase().includes(q) ?? false) ||
      (font.license?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function mergeCatalogs(curated: CatalogFont[], synced: CatalogFont[]): CatalogFont[] {
  const map = new Map<string, CatalogFont>();
  for (const font of curated) {
    map.set(font.id, font);
  }
  for (const font of synced) {
    if (!map.has(font.id)) {
      map.set(font.id, font);
    }
  }
  return Array.from(map.values());
}

export function isVerifiedOpenLicense(license: string | null | undefined): boolean {
  if (!license) return false;
  const upper = license.toUpperCase();
  return (
    upper.includes('OFL') ||
    upper.includes('APACHE') ||
    upper.includes('MIT') ||
    upper.includes('UFL') ||
    upper.includes('GPL') ||
    upper.includes('BSD') ||
    upper.includes('CC0') ||
    upper.includes('UNLICENSE')
  );
}

export function slugifyFontId(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
