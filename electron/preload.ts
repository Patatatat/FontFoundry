import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type {
  AppSettings,
  CatalogFont,
  FontCategory,
  FontFoundryAPI,
  FontRefType,
} from '../src/shared/types';

const api: FontFoundryAPI = {
  bootstrap: () => ipcRenderer.invoke('ff:bootstrap'),

  // Catalog
  syncCatalog: () => ipcRenderer.invoke('ff:syncCatalog'),
  toggleCatalogFavorite: (catalogId: string) =>
    ipcRenderer.invoke('ff:toggleCatalogFavorite', catalogId),
  downloadCatalogFont: (catalogFont: CatalogFont) =>
    ipcRenderer.invoke('ff:downloadCatalogFont', catalogFont),

  // Library
  importFontsDialog: () => ipcRenderer.invoke('ff:importFontsDialog'),
  importFolderDialog: () => ipcRenderer.invoke('ff:importFolderDialog'),
  importFontPaths: (filePaths: string[]) =>
    ipcRenderer.invoke('ff:importFontPaths', filePaths),
  getLibraryFonts: () => ipcRenderer.invoke('ff:getLibraryFonts'),
  toggleLibraryFavorite: (libraryFontId: string) =>
    ipcRenderer.invoke('ff:toggleLibraryFavorite', libraryFontId),
  updateLibraryCategory: (libraryFontId: string, category: FontCategory | null) =>
    ipcRenderer.invoke('ff:updateLibraryCategory', libraryFontId, category),
  removeLibraryFont: (libraryFontId: string) =>
    ipcRenderer.invoke('ff:removeLibraryFont', libraryFontId),
  getFontBinary: (libraryFontId: string) =>
    ipcRenderer.invoke('ff:getFontBinary', libraryFontId),

  // Native installation
  installFont: (libraryFontId: string) => ipcRenderer.invoke('ff:installFont', libraryFontId),
  uninstallFont: (libraryFontId: string) => ipcRenderer.invoke('ff:uninstallFont', libraryFontId),
  scanSystemFonts: () => ipcRenderer.invoke('ff:scanSystemFonts'),
  getInstalledFonts: () => ipcRenderer.invoke('ff:getInstalledFonts'),

  // Collections
  getCollections: () => ipcRenderer.invoke('ff:getCollections'),
  createCollection: (input: { name: string; description?: string; color?: string }) =>
    ipcRenderer.invoke('ff:createCollection', input),
  updateCollection: (
    id: string,
    input: { name?: string; description?: string; color?: string }
  ) => ipcRenderer.invoke('ff:updateCollection', id, input),
  deleteCollection: (id: string) => ipcRenderer.invoke('ff:deleteCollection', id),
  addFontToCollection: (collectionId: string, fontRefType: FontRefType, fontRefId: string) =>
    ipcRenderer.invoke('ff:addFontToCollection', collectionId, fontRefType, fontRefId),
  removeFontFromCollection: (collectionId: string, fontRefType: FontRefType, fontRefId: string) =>
    ipcRenderer.invoke('ff:removeFontFromCollection', collectionId, fontRefType, fontRefId),

  // Settings & backup
  updateSettings: (partial: Partial<AppSettings>) =>
    ipcRenderer.invoke('ff:updateSettings', partial),
  exportBackupDialog: () => ipcRenderer.invoke('ff:exportBackupDialog'),
  importBackupDialog: () => ipcRenderer.invoke('ff:importBackupDialog'),

  // Safe shell helpers
  openExternalUrl: (url: string) => ipcRenderer.invoke('ff:openExternalUrl', url),
  revealDirectory: (target: 'data' | 'library' | 'fonts') =>
    ipcRenderer.invoke('ff:revealDirectory', target),
  getPathForFile: (file: File) => {
    try {
      return webUtils.getPathForFile(file);
    } catch {
      return '';
    }
  },
};

contextBridge.exposeInMainWorld('fontFoundry', api);
