import { useEffect, useState } from 'react';
import { getGoogleFontsCssUrl } from '@shared/catalog';
import type { CatalogFont, LibraryFont } from '@shared/types';

const loadedGoogleIds = new Set<string>();
const failedGoogleIds = new Set<string>();
const loadedLibraryFamily = new Map<string, string>();
const inflightLibrary = new Map<string, Promise<string | null>>();

export function getLibraryFontCssFamily(libraryFontId: string): string {
  return `FF_Local_${libraryFontId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`;
}

export async function loadGoogleFontStylesheet(font: CatalogFont, offlineMode: boolean): Promise<boolean> {
  if (offlineMode) return false;
  if (loadedGoogleIds.has(font.id)) return true;
  if (failedGoogleIds.has(font.id)) return false;

  const url = getGoogleFontsCssUrl(font);
  const existing = document.querySelector(`link[data-ff-font="${font.id}"]`);
  if (existing) {
    loadedGoogleIds.add(font.id);
    return true;
  }

  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    link.dataset.ffFont = font.id;
    link.onload = () => {
      loadedGoogleIds.add(font.id);
      resolve(true);
    };
    link.onerror = () => {
      failedGoogleIds.add(font.id);
      resolve(false);
    };
    document.head.appendChild(link);
  });
}

export async function ensureLibraryFontLoaded(font: LibraryFont): Promise<string | null> {
  const existing = loadedLibraryFamily.get(font.id);
  if (existing) return existing;

  const inflight = inflightLibrary.get(font.id);
  if (inflight) return inflight;

  const promise = (async () => {
    try {
      const binary = await window.fontFoundry.getFontBinary(font.id);
      if (!binary) return null;
      const cssFamily = getLibraryFontCssFamily(font.id);
      const bufferCopy = new Uint8Array(binary.data).buffer;
      const fontFace = new FontFace(cssFamily, bufferCopy, {
        weight: font.weight ? String(font.weight) : 'normal',
        style: font.style,
      });
      await fontFace.load();
      document.fonts.add(fontFace);
      loadedLibraryFamily.set(font.id, cssFamily);
      return cssFamily;
    } catch {
      return null;
    } finally {
      inflightLibrary.delete(font.id);
    }
  })();

  inflightLibrary.set(font.id, promise);
  return promise;
}

export function useCatalogFontFace(font: CatalogFont | null, offlineMode: boolean): boolean {
  const [loaded, setLoaded] = useState(() => (font ? loadedGoogleIds.has(font.id) : false));

  useEffect(() => {
    if (!font || offlineMode) {
      setLoaded(false);
      return;
    }
    if (loadedGoogleIds.has(font.id)) {
      setLoaded(true);
      return;
    }
    let active = true;
    void loadGoogleFontStylesheet(font, offlineMode).then((ok) => {
      if (active) setLoaded(ok);
    });
    return () => {
      active = false;
    };
  }, [font, offlineMode]);

  return loaded;
}

export function useLibraryFontFace(font: LibraryFont | null): string | null {
  const [family, setFamily] = useState<string | null>(() =>
    font ? loadedLibraryFamily.get(font.id) ?? null : null
  );

  useEffect(() => {
    if (!font) {
      setFamily(null);
      return;
    }
    const cached = loadedLibraryFamily.get(font.id);
    if (cached) {
      setFamily(cached);
      return;
    }
    let active = true;
    void ensureLibraryFontLoaded(font).then((cssFamily) => {
      if (active) setFamily(cssFamily);
    });
    return () => {
      active = false;
    };
  }, [font]);

  return family;
}
