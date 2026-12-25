import { useCallback, useEffect, useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { CURATED_CATALOG } from '@shared/catalog';
import { mergeCatalogs } from '@shared/fontUtils';
import type {
  AppSettings,
  CatalogFont,
  Collection,
  CollectionItem,
  DataPathsInfo,
  FontCategory,
  FontRef,
  ImportResult,
  InstalledFontRecord,
  LibraryFont,
  NavSection,
  SystemFontInfo,
} from '@shared/types';
import { FontDetailDrawer, type InspectTarget } from './components/FontDetailDrawer';
import {
  AddToCollectionModal,
  ImportReportModal,
  InstallConfirmModal,
  ToastStack,
  type ToastMessage,
} from './components/Modals';
import { Sidebar } from './components/Sidebar';
import { ComparePage } from './pages/ComparePage';
import { CollectionsPage } from './pages/CollectionsPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { InstalledFontsPage } from './pages/InstalledFontsPage';
import { LibraryPage } from './pages/LibraryPage';
import { PreviewStudioPage } from './pages/PreviewStudioPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const [ready, setReady] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSection>('discover');
  const [libraryFonts, setLibraryFonts] = useState<LibraryFont[]>([]);
  const [catalogFavorites, setCatalogFavorites] = useState<string[]>([]);
  const [syncedCatalog, setSyncedCatalog] = useState<CatalogFont[]>([]);
  const [syncedCatalogAt, setSyncedCatalogAt] = useState<string | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [installedRecords, setInstalledRecords] = useState<InstalledFontRecord[]>([]);
  const [systemFonts, setSystemFonts] = useState<SystemFontInfo[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'light',
    offlineMode: false,
    defaultPreviewText: 'Sphinx of black quartz, judge my vow.',
    defaultPreviewSize: 36,
    confirmBeforeInstall: true,
    confirmBeforeUninstall: true,
  });
  const [paths, setPaths] = useState<DataPathsInfo>({
    platform: 'win32',
    dataDir: '',
    databasePath: '',
    libraryDir: '',
    userFontInstallDir: '',
  });
  const [appVersion, setAppVersion] = useState('1.0.0');

  // Interactive workspace state
  const [studioRef, setStudioRef] = useState<FontRef | null>({ type: 'catalog', id: 'fraunces' });
  const [compareRefs, setCompareRefs] = useState<FontRef[]>([
    { type: 'catalog', id: 'inter' },
    { type: 'catalog', id: 'fraunces' },
    { type: 'catalog', id: 'jetbrains-mono' },
  ]);
  const [inspectTarget, setInspectTarget] = useState<InspectTarget | null>(null);
  const [collectTarget, setCollectTarget] = useState<{ name: string; ref: FontRef } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ mode: 'install' | 'uninstall'; font: LibraryFont } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [importReport, setImportReport] = useState<ImportResult | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [scanningSystem, setScanningSystem] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, tone, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const catalog = useMemo(() => mergeCatalogs(CURATED_CATALOG, syncedCatalog), [syncedCatalog]);
  const favoriteSet = useMemo(() => new Set(catalogFavorites), [catalogFavorites]);

  // Theme resolution
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  );
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : settings.theme;

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  // Bootstrap from Electron SQLite backend
  const refreshSystemFonts = useCallback(async () => {
    setScanningSystem(true);
    try {
      const scan = await window.fontFoundry.scanSystemFonts();
      setSystemFonts(scan.fonts);
      const [lib, inst] = await Promise.all([
        window.fontFoundry.getLibraryFonts(),
        window.fontFoundry.getInstalledFonts(),
      ]);
      setLibraryFonts(lib);
      setInstalledRecords(inst);
    } finally {
      setScanningSystem(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      const data = await window.fontFoundry.bootstrap();
      setLibraryFonts(data.libraryFonts);
      setCatalogFavorites(data.catalogFavorites);
      setSyncedCatalog(data.syncedCatalog);
      setSyncedCatalogAt(data.syncedCatalogAt);
      setCollections(data.collections);
      setInstalledRecords(data.installedFonts);
      setSettings(data.settings);
      setPaths(data.paths);
      setAppVersion(data.appVersion);
      setReady(true);
      void refreshSystemFonts();
    })();
  }, [refreshSystemFonts]);

  // Import handlers
  const handleImportReport = useCallback(
    async (res: ImportResult | null) => {
      if (!res) return;
      const lib = await window.fontFoundry.getLibraryFonts();
      setLibraryFonts(lib);
      if (res.failed.length > 0 || res.duplicates.length > 0 || res.imported.length > 1) {
        setImportReport(res);
      } else if (res.imported.length === 1) {
        toast(`Imported "${res.imported[0].name}" into My Library.`, 'success');
      }
      if (res.imported.length > 0) {
        setActiveSection('library');
      }
    },
    [toast]
  );

  const handleImportFiles = useCallback(async () => {
    const res = await window.fontFoundry.importFontsDialog();
    await handleImportReport(res);
  }, [handleImportReport]);

  const handleImportFolder = useCallback(async () => {
    const res = await window.fontFoundry.importFolderDialog();
    await handleImportReport(res);
  }, [handleImportReport]);

  // Global drag & drop import
  useEffect(() => {
    let depth = 0;
    const onDragEnter = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) {
        e.preventDefault();
        depth++;
        setDragActive(true);
      }
    };
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) {
        e.preventDefault();
      }
    };
    const onDragLeave = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) {
        depth = Math.max(0, depth - 1);
        if (depth === 0) setDragActive(false);
      }
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setDragActive(false);
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length === 0) return;
      const filePaths = files.map((f) => window.fontFoundry.getPathForFile(f)).filter(Boolean);
      if (filePaths.length === 0) {
        toast('Could not read local paths for dropped files.', 'error');
        return;
      }
      void window.fontFoundry.importFontPaths(filePaths).then(handleImportReport);
    };
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleImportReport, toast]);

  // Settings
  const handleUpdateSettings = useCallback(async (partial: Partial<AppSettings>) => {
    const updated = await window.fontFoundry.updateSettings(partial);
    setSettings(updated);
  }, []);

  const handleToggleTheme = useCallback(() => {
    void handleUpdateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' });
  }, [handleUpdateSettings, resolvedTheme]);

  // Compare
  const handleToggleCompare = useCallback(
    (ref: FontRef) => {
      setCompareRefs((prev) => {
        const exists = prev.some((r) => r.type === ref.type && r.id === ref.id);
        if (exists) return prev.filter((r) => !(r.type === ref.type && r.id === ref.id));
        if (prev.length >= 4) {
          toast('Compare supports up to 4 fonts at once. Remove one first.', 'info');
          return prev;
        }
        toast('Added to Compare workspace.', 'success');
        return [...prev, ref];
      });
    },
    [toast]
  );

  // Catalog actions
  const handleSyncCatalog = useCallback(async () => {
    setSyncingCatalog(true);
    try {
      const res = await window.fontFoundry.syncCatalog();
      if (res.ok) {
        const boot = await window.fontFoundry.bootstrap();
        setSyncedCatalog(boot.syncedCatalog);
        setSyncedCatalogAt(boot.syncedCatalogAt);
        toast(`Synced ${res.syncedCount} open-license fonts.`, 'success');
      } else {
        toast(res.error ?? 'Could not sync catalog.', 'error');
      }
    } finally {
      setSyncingCatalog(false);
    }
  }, [toast]);

  const handleDownloadCatalogFont = useCallback(
    async (font: CatalogFont) => {
      setDownloadingId(font.id);
      try {
        const res = await window.fontFoundry.downloadCatalogFont(font);
        if (res.ok && res.font) {
          const lib = await window.fontFoundry.getLibraryFonts();
          setLibraryFonts(lib);
          toast(
            res.duplicate
              ? `"${font.name}" is already in your library.`
              : `Saved "${font.name}" to My Library.`,
            'success'
          );
        } else {
          toast(res.error ?? 'Download failed.', 'error');
        }
      } finally {
        setDownloadingId(null);
      }
    },
    [toast]
  );

  const handleToggleCatalogFavorite = useCallback(async (id: string) => {
    const updated = await window.fontFoundry.toggleCatalogFavorite(id);
    setCatalogFavorites(updated);
  }, []);

  // Library actions
  const handleToggleLibraryFavorite = useCallback(async (id: string) => {
    const updated = await window.fontFoundry.toggleLibraryFavorite(id);
    if (updated) {
      setLibraryFonts((prev) => prev.map((f) => (f.id === id ? updated : f)));
      setInspectTarget((prev) =>
        prev?.type === 'library' && prev.font.id === id ? { type: 'library', font: updated } : prev
      );
    }
  }, []);

  const handleUpdateLibraryCategory = useCallback(async (id: string, category: FontCategory | null) => {
    const updated = await window.fontFoundry.updateLibraryCategory(id, category);
    if (updated) {
      setLibraryFonts((prev) => prev.map((f) => (f.id === id ? updated : f)));
      setInspectTarget((prev) =>
        prev?.type === 'library' && prev.font.id === id ? { type: 'library', font: updated } : prev
      );
    }
  }, []);

  const executeInstall = useCallback(
    async (font: LibraryFont) => {
      setConfirmBusy(true);
      try {
        const res = await window.fontFoundry.installFont(font.id);
        if (res.ok) {
          await refreshSystemFonts();
          const refreshed = await window.fontFoundry.getLibraryFonts();
          const latest = refreshed.find((f) => f.id === font.id);
          if (latest) {
            setInspectTarget((prev) =>
              prev?.type === 'library' && prev.font.id === font.id ? { type: 'library', font: latest } : prev
            );
          }
          toast(`Installed "${font.name}" to your user fonts.`, 'success');
          setConfirmModal(null);
        } else {
          toast(res.error ?? 'Installation failed.', 'error');
        }
      } finally {
        setConfirmBusy(false);
      }
    },
    [refreshSystemFonts, toast]
  );

  const executeUninstall = useCallback(
    async (font: LibraryFont) => {
      setConfirmBusy(true);
      try {
        const res = await window.fontFoundry.uninstallFont(font.id);
        if (res.ok) {
          await refreshSystemFonts();
          const refreshed = await window.fontFoundry.getLibraryFonts();
          const latest = refreshed.find((f) => f.id === font.id);
          if (latest) {
            setInspectTarget((prev) =>
              prev?.type === 'library' && prev.font.id === font.id ? { type: 'library', font: latest } : prev
            );
          }
          toast(`Uninstalled "${font.name}" from your system.`, 'success');
          setConfirmModal(null);
        } else {
          toast(res.error ?? 'Uninstall failed.', 'error');
        }
      } finally {
        setConfirmBusy(false);
      }
    },
    [refreshSystemFonts, toast]
  );

  const handleRequestInstall = useCallback(
    (font: LibraryFont) => {
      if (settings.confirmBeforeInstall) {
        setConfirmModal({ mode: 'install', font });
      } else {
        void executeInstall(font);
      }
    },
    [executeInstall, settings.confirmBeforeInstall]
  );

  const handleRequestUninstall = useCallback(
    (font: LibraryFont) => {
      if (settings.confirmBeforeUninstall) {
        setConfirmModal({ mode: 'uninstall', font });
      } else {
        void executeUninstall(font);
      }
    },
    [executeUninstall, settings.confirmBeforeUninstall]
  );

  const handleRemoveLibraryFont = useCallback(
    async (font: LibraryFont) => {
      const res = await window.fontFoundry.removeLibraryFont(font.id);
      if (res.ok) {
        setLibraryFonts((prev) => prev.filter((f) => f.id !== font.id));
        setCompareRefs((prev) => prev.filter((r) => !(r.type === 'library' && r.id === font.id)));
        if (inspectTarget?.type === 'library' && inspectTarget.font.id === font.id) {
          setInspectTarget(null);
        }
        toast(`Removed "${font.name}" from library.`, 'info');
      } else {
        toast(res.error ?? 'Could not remove font.', 'error');
      }
    },
    [inspectTarget, toast]
  );

  // Collections
  const handleCreateCollection = useCallback(
    async (input: { name: string; description: string; color: string }) => {
      const created = await window.fontFoundry.createCollection(input);
      setCollections((prev) => [created, ...prev]);
      toast(`Created collection "${created.name}".`, 'success');
    },
    [toast]
  );

  const handleUpdateCollection = useCallback(
    async (id: string, input: { name: string; description: string; color: string }) => {
      const updated = await window.fontFoundry.updateCollection(id, input);
      if (updated) setCollections((prev) => prev.map((c) => (c.id === id ? updated : c)));
    },
    []
  );

  const handleDeleteCollection = useCallback(
    async (id: string) => {
      const ok = await window.fontFoundry.deleteCollection(id);
      if (ok) {
        setCollections((prev) => prev.filter((c) => c.id !== id));
        toast('Collection deleted.', 'info');
      }
    },
    [toast]
  );

  const handleToggleCollectionItem = useCallback(
    async (collectionId: string, currentlyIncluded: boolean) => {
      if (!collectTarget) return;
      const updated = currentlyIncluded
        ? await window.fontFoundry.removeFontFromCollection(
            collectionId,
            collectTarget.ref.type,
            collectTarget.ref.id
          )
        : await window.fontFoundry.addFontToCollection(
            collectionId,
            collectTarget.ref.type,
            collectTarget.ref.id
          );
      if (updated) {
        setCollections((prev) => prev.map((c) => (c.id === collectionId ? updated : c)));
      }
    },
    [collectTarget]
  );

  const handleInspectRef = useCallback(
    (ref: FontRef) => {
      if (ref.type === 'catalog') {
        const f = catalog.find((c) => c.id === ref.id);
        if (f) setInspectTarget({ type: 'catalog', font: f });
      } else {
        const f = libraryFonts.find((l) => l.id === ref.id);
        if (f) setInspectTarget({ type: 'library', font: f });
      }
    },
    [catalog, libraryFonts]
  );

  if (!ready) {
    return (
      <div
        className="flex h-full items-center justify-center"
        style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-muted)' }}
      >
        <div className="text-center">
          <div className="font-editorial text-[28px] font-semibold" style={{ color: 'var(--ink)' }}>
            FontFoundry
          </div>
          <div className="mt-1 text-[12px]">Loading local library…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full overflow-hidden" style={{ backgroundColor: 'var(--bg)' }}>
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onImportClick={() => void handleImportFiles()}
        libraryCount={libraryFonts.length}
        compareCount={compareRefs.length}
        collectionsCount={collections.length}
        installedCount={installedRecords.length}
        resolvedTheme={resolvedTheme}
        onToggleTheme={handleToggleTheme}
        offlineMode={settings.offlineMode}
      />

      <main className="relative flex-1 overflow-hidden">
        {activeSection === 'discover' && (
          <DiscoverPage
            catalog={catalog}
            favorites={favoriteSet}
            compareRefs={compareRefs}
            offlineMode={settings.offlineMode}
            defaultPreviewText={settings.defaultPreviewText}
            defaultPreviewSize={settings.defaultPreviewSize}
            syncedCatalogAt={syncedCatalogAt}
            syncing={syncingCatalog}
            downloadingId={downloadingId}
            onSyncCatalog={() => void handleSyncCatalog()}
            onToggleFavorite={(id) => void handleToggleCatalogFavorite(id)}
            onToggleCompare={handleToggleCompare}
            onOpenStudio={(ref) => {
              setStudioRef(ref);
              setActiveSection('studio');
            }}
            onInspect={(font) => setInspectTarget({ type: 'catalog', font })}
            onCollect={(font) =>
              setCollectTarget({ name: font.name, ref: { type: 'catalog', id: font.id } })
            }
            onDownload={(font) => void handleDownloadCatalogFont(font)}
          />
        )}

        {activeSection === 'studio' && (
          <PreviewStudioPage
            catalog={catalog}
            libraryFonts={libraryFonts}
            selectedRef={studioRef}
            offlineMode={settings.offlineMode}
            defaultPreviewText={settings.defaultPreviewText}
            onSelectRef={setStudioRef}
            onAddCompare={(ref) => {
              handleToggleCompare(ref);
              setActiveSection('compare');
            }}
            onInspectRef={handleInspectRef}
          />
        )}

        {activeSection === 'compare' && (
          <ComparePage
            catalog={catalog}
            libraryFonts={libraryFonts}
            compareRefs={compareRefs}
            offlineMode={settings.offlineMode}
            defaultPreviewText={settings.defaultPreviewText}
            onAddCompare={(ref) => setCompareRefs((prev) => (prev.length < 4 ? [...prev, ref] : prev))}
            onRemoveCompare={(idx) => setCompareRefs((prev) => prev.filter((_, i) => i !== idx))}
            onReplaceCompare={(idx, ref) =>
              setCompareRefs((prev) => prev.map((r, i) => (i === idx ? ref : r)))
            }
          />
        )}

        {activeSection === 'library' && (
          <LibraryPage
            fonts={libraryFonts}
            compareRefs={compareRefs}
            onImportFiles={() => void handleImportFiles()}
            onImportFolder={() => void handleImportFolder()}
            onToggleFavorite={(id) => void handleToggleLibraryFavorite(id)}
            onToggleCompare={handleToggleCompare}
            onOpenStudio={(ref) => {
              setStudioRef(ref);
              setActiveSection('studio');
            }}
            onInspect={(font) => setInspectTarget({ type: 'library', font })}
            onCollect={(font) =>
              setCollectTarget({ name: font.name, ref: { type: 'library', id: font.id } })
            }
            onInstall={handleRequestInstall}
            onUninstall={handleRequestUninstall}
            onRemove={(font) => void handleRemoveLibraryFont(font)}
          />
        )}

        {activeSection === 'collections' && (
          <CollectionsPage
            collections={collections}
            catalog={catalog}
            libraryFonts={libraryFonts}
            offlineMode={settings.offlineMode}
            onCreate={handleCreateCollection}
            onUpdate={handleUpdateCollection}
            onDelete={handleDeleteCollection}
            onRemoveItem={async (cid: string, item: CollectionItem) => {
              const updated = await window.fontFoundry.removeFontFromCollection(
                cid,
                item.fontRefType,
                item.fontRefId
              );
              if (updated) setCollections((prev) => prev.map((c) => (c.id === cid ? updated : c)));
            }}
            onOpenStudio={(ref) => {
              setStudioRef(ref);
              setActiveSection('studio');
            }}
            onLaunchCompare={(refs) => {
              setCompareRefs(refs);
              setActiveSection('compare');
            }}
            onInspectRef={handleInspectRef}
          />
        )}

        {activeSection === 'installed' && (
          <InstalledFontsPage
            installedRecords={installedRecords}
            libraryFonts={libraryFonts}
            systemFonts={systemFonts}
            userFontInstallDir={paths.userFontInstallDir}
            platform={paths.platform}
            scanning={scanningSystem}
            onRefresh={() => void refreshSystemFonts()}
            onInstall={handleRequestInstall}
            onUninstall={handleRequestUninstall}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsPage
            settings={settings}
            paths={paths}
            appVersion={appVersion}
            onUpdateSettings={(partial) => void handleUpdateSettings(partial)}
            onExportBackup={() => {
              void window.fontFoundry.exportBackupDialog().then((res) => {
                if (res.ok) toast('Backup exported successfully.', 'success');
                else if (!res.canceled) toast(res.error ?? 'Export failed.', 'error');
              });
            }}
            onImportBackup={() => {
              void window.fontFoundry.importBackupDialog().then(async (res) => {
                if (res.ok) {
                  const boot = await window.fontFoundry.bootstrap();
                  setCollections(boot.collections);
                  setCatalogFavorites(boot.catalogFavorites);
                  setSettings(boot.settings);
                  toast(`Backup imported (${res.collectionsAdded ?? 0} collections added).`, 'success');
                } else if (!res.canceled) {
                  toast(res.error ?? 'Import failed.', 'error');
                }
              });
            }}
          />
        )}
      </main>

      {/* Global Drag & Drop Overlay */}
      {dragActive && (
        <div
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-8"
          style={{ backgroundColor: 'rgba(20, 20, 19, 0.55)', backdropFilter: 'blur(3px)' }}
        >
          <div
            className="flex flex-col items-center rounded-2xl border-2 border-dashed px-14 py-12 text-center"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--accent)' }}
          >
            <Upload size={42} style={{ color: 'var(--accent)' }} />
            <div className="mt-4 font-editorial text-[24px] font-semibold" style={{ color: 'var(--ink)' }}>
              Drop font files to import
            </div>
            <div className="mt-1 text-[13px]" style={{ color: 'var(--ink-secondary)' }}>
              Supports TTF, OTF, WOFF, and WOFF2
            </div>
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      <FontDetailDrawer
        target={inspectTarget}
        offlineMode={settings.offlineMode}
        platform={paths.platform}
        isCatalogFavorite={
          inspectTarget?.type === 'catalog' ? favoriteSet.has(inspectTarget.font.id) : false
        }
        isInCompare={
          inspectTarget
            ? compareRefs.some(
                (r) => r.type === inspectTarget.type && r.id === inspectTarget.font.id
              )
            : false
        }
        onClose={() => setInspectTarget(null)}
        onOpenStudio={() => {
          if (!inspectTarget) return;
          setStudioRef({ type: inspectTarget.type, id: inspectTarget.font.id });
          setInspectTarget(null);
          setActiveSection('studio');
        }}
        onToggleCompare={() => {
          if (!inspectTarget) return;
          handleToggleCompare({ type: inspectTarget.type, id: inspectTarget.font.id });
        }}
        onToggleFavorite={() => {
          if (!inspectTarget) return;
          if (inspectTarget.type === 'catalog') {
            void handleToggleCatalogFavorite(inspectTarget.font.id);
          } else {
            void handleToggleLibraryFavorite(inspectTarget.font.id);
          }
        }}
        onAddToCollection={() => {
          if (!inspectTarget) return;
          setCollectTarget({
            name: inspectTarget.font.name,
            ref: { type: inspectTarget.type, id: inspectTarget.font.id },
          });
        }}
        onDownloadCatalog={(font) => void handleDownloadCatalogFont(font)}
        onInstallLibrary={handleRequestInstall}
        onUninstallLibrary={handleRequestUninstall}
        onUpdateCategory={(id, cat) => void handleUpdateLibraryCategory(id, cat)}
        downloading={
          inspectTarget?.type === 'catalog' && downloadingId === inspectTarget.font.id
        }
      />

      {/* Modals */}
      {collectTarget && (
        <AddToCollectionModal
          fontName={collectTarget.name}
          fontRefType={collectTarget.ref.type}
          fontRefId={collectTarget.ref.id}
          collections={collections}
          onToggle={handleToggleCollectionItem}
          onCreateAndAdd={async (name) => {
            const created = await window.fontFoundry.createCollection({ name });
            const updated = await window.fontFoundry.addFontToCollection(
              created.id,
              collectTarget.ref.type,
              collectTarget.ref.id
            );
            setCollections((prev) => [updated ?? created, ...prev]);
            toast(`Added to "${name}".`, 'success');
          }}
          onClose={() => setCollectTarget(null)}
        />
      )}

      {confirmModal && (
        <InstallConfirmModal
          mode={confirmModal.mode}
          font={confirmModal.font}
          targetDir={paths.userFontInstallDir}
          platform={paths.platform}
          busy={confirmBusy}
          onCancel={() => setConfirmModal(null)}
          onConfirm={() => {
            if (confirmModal.mode === 'install') {
              void executeInstall(confirmModal.font);
            } else {
              void executeUninstall(confirmModal.font);
            }
          }}
        />
      )}

      {importReport && (
        <ImportReportModal report={importReport} onClose={() => setImportReport(null)} />
      )}

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
