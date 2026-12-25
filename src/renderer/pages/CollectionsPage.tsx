import React, { useMemo, useState } from 'react';
import {
  Columns2,
  Edit3,
  FolderKanban,
  FolderPlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { getCategoryLabel } from '@shared/fontUtils';
import type { CatalogFont, Collection, CollectionItem, FontRef, LibraryFont } from '@shared/types';
import { useCatalogFontFace, useLibraryFontFace } from '../hooks/useFontLoader';

interface CollectionsPageProps {
  collections: Collection[];
  catalog: CatalogFont[];
  libraryFonts: LibraryFont[];
  offlineMode: boolean;
  onCreate: (input: { name: string; description: string; color: string }) => Promise<void>;
  onUpdate: (id: string, input: { name: string; description: string; color: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onRemoveItem: (collectionId: string, item: CollectionItem) => Promise<void>;
  onOpenStudio: (ref: FontRef) => void;
  onLaunchCompare: (refs: FontRef[]) => void;
  onInspectRef: (ref: FontRef) => void;
}

const COLOR_OPTIONS = ['#C8553D', '#2C6E49', '#2E5E99', '#8A5A2B', '#6A4C93', '#495057'];

const STARTER_TEMPLATES = [
  { name: 'Modern UI', description: 'Clean geometric and humanist typefaces for digital interfaces.', color: '#2E5E99' },
  { name: 'Gaming Projects', description: 'Bold display, sci-fi, and retro pixel fonts for games and HUDs.', color: '#C8553D' },
  { name: 'Minimalist', description: 'Restrained, timeless sans and serif staples.', color: '#495057' },
  { name: 'Pixel Fonts', description: 'Crisp bitmap-inspired display and terminal typefaces.', color: '#6A4C93' },
  { name: 'Logos', description: 'Distinctive wordmark candidates with strong silhouettes.', color: '#8A5A2B' },
  { name: 'Personal Favorites', description: 'Go-to typefaces saved for future projects.', color: '#2C6E49' },
];

const CollectionItemCard: React.FC<{
  item: CollectionItem;
  catalog: CatalogFont[];
  libraryFonts: LibraryFont[];
  offlineMode: boolean;
  onOpenStudio: () => void;
  onInspect: () => void;
  onRemove: () => void;
}> = ({ item, catalog, libraryFonts, offlineMode, onOpenStudio, onInspect, onRemove }) => {
  const cFont = item.fontRefType === 'catalog' ? catalog.find((f) => f.id === item.fontRefId) ?? null : null;
  const lFont = item.fontRefType === 'library' ? libraryFonts.find((f) => f.id === item.fontRefId) ?? null : null;
  const cLoaded = useCatalogFontFace(cFont, offlineMode);
  const lFamily = useLibraryFontFace(lFont);

  const name = cFont?.name ?? lFont?.name ?? `Missing font (${item.fontRefId})`;
  const cssFamily = cFont
    ? cLoaded
      ? `"${cFont.googleFontsFamily}", sans-serif`
      : 'inherit'
    : lFamily
      ? `"${lFamily}", sans-serif`
      : 'inherit';

  return (
    <div
      className="flex flex-col justify-between rounded-xl border p-4"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <button
            onClick={onInspect}
            className="cursor-pointer truncate text-[14px] font-semibold hover:underline"
            style={{ color: 'var(--ink)' }}
          >
            {name}
          </button>
          <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
            {cFont ? `Catalog · ${getCategoryLabel(cFont.category)}` : lFont ? `Library · ${lFont.format.toUpperCase()}` : 'Removed'}
          </div>
        </div>
        <button
          onClick={onRemove}
          title="Remove from collection"
          className="cursor-pointer rounded p-1"
          style={{ color: 'var(--ink-muted)' }}
        >
          <X size={14} />
        </button>
      </div>

      <div
        onClick={onOpenStudio}
        className="my-4 cursor-pointer truncate text-[28px] leading-snug"
        style={{ fontFamily: cssFamily, color: 'var(--ink)' }}
      >
        Aa Bb Gg 0123
      </div>

      <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--ink-muted)' }}>
        <span>{cFont?.license ?? lFont?.license ?? '—'}</span>
        <button
          onClick={onOpenStudio}
          className="cursor-pointer font-medium hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          Open in Studio
        </button>
      </div>
    </div>
  );
};

export const CollectionsPage: React.FC<CollectionsPageProps> = ({
  collections,
  catalog,
  libraryFonts,
  offlineMode,
  onCreate,
  onUpdate,
  onDelete,
  onRemoveItem,
  onOpenStudio,
  onLaunchCompare,
  onInspectRef,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(collections[0]?.id ?? null);
  const [editing, setEditing] = useState<{ mode: 'create' | 'edit'; id?: string; name: string; description: string; color: string } | null>(null);

  const activeCollection = useMemo(
    () => collections.find((c) => c.id === selectedId) ?? collections[0] ?? null,
    [collections, selectedId]
  );

  const existingNames = useMemo(
    () => new Set(collections.map((c) => c.name.toLowerCase())),
    [collections]
  );

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    if (editing.mode === 'create') {
      await onCreate({ name: editing.name, description: editing.description, color: editing.color });
    } else if (editing.id) {
      await onUpdate(editing.id, { name: editing.name, description: editing.description, color: editing.color });
    }
    setEditing(null);
  };

  return (
    <div className="ff-fade-in flex h-full overflow-hidden">
      {/* Collections list */}
      <aside
        className="flex w-[280px] shrink-0 flex-col border-r"
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center justify-between border-b px-5 py-5" style={{ borderColor: 'var(--border)' }}>
          <h1 className="font-editorial text-[24px] font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
            Collections
          </h1>
          <button
            onClick={() => setEditing({ mode: 'create', name: '', description: '', color: '#C8553D' })}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-white"
            style={{ backgroundColor: 'var(--accent)' }}
            title="New collection"
          >
            <Plus size={16} />
          </button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-3">
          {collections.length === 0 ? (
            <p className="px-2 py-8 text-center text-[12px]" style={{ color: 'var(--ink-muted)' }}>
              No collections yet. Create one or pick a starter template on the right.
            </p>
          ) : (
            collections.map((col) => {
              const active = activeCollection?.id === col.id;
              return (
                <button
                  key={col.id}
                  onClick={() => setSelectedId(col.id)}
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--ink)',
                  }}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: col.color }}
                    />
                    <span className="truncate text-[13px] font-medium">{col.name}</span>
                  </span>
                  <span className="text-[11px] tabular-nums opacity-70">{col.items.length}</span>
                </button>
              );
            })
          )}
        </div>

        {/* Starter templates */}
        <div className="border-t p-4" style={{ borderColor: 'var(--border)' }}>
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
            Quick Templates
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STARTER_TEMPLATES.filter((t) => !existingNames.has(t.name.toLowerCase())).map((tpl) => (
              <button
                key={tpl.name}
                onClick={() => void onCreate(tpl)}
                className="flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)', backgroundColor: 'var(--bg)' }}
              >
                <FolderPlus size={11} />
                <span>{tpl.name}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Active collection detail */}
      <div className="flex flex-1 flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg)' }}>
        {activeCollection ? (
          <>
            <header className="flex flex-wrap items-center justify-between gap-4 border-b px-8 py-6" style={{ borderColor: 'var(--border)' }}>
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: activeCollection.color }} />
                  <h2 className="font-editorial truncate text-[26px] font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
                    {activeCollection.name}
                  </h2>
                </div>
                {activeCollection.description && (
                  <p className="mt-1 text-[13px]" style={{ color: 'var(--ink-secondary)' }}>
                    {activeCollection.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {activeCollection.items.length > 0 && (
                  <button
                    onClick={() =>
                      onLaunchCompare(
                        activeCollection.items.slice(0, 4).map((i) => ({
                          type: i.fontRefType,
                          id: i.fontRefId,
                        }))
                      )
                    }
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                  >
                    <Columns2 size={14} />
                    <span>Compare Set</span>
                  </button>
                )}
                <button
                  onClick={() =>
                    setEditing({
                      mode: 'edit',
                      id: activeCollection.id,
                      name: activeCollection.name,
                      description: activeCollection.description,
                      color: activeCollection.color,
                    })
                  }
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
                >
                  <Edit3 size={13} />
                  <span>Rename</span>
                </button>
                <button
                  onClick={() => void onDelete(activeCollection.id)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium"
                  style={{ backgroundColor: 'var(--danger-soft)', borderColor: 'transparent', color: 'var(--danger)' }}
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto px-8 py-6">
              {activeCollection.items.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-20 text-center" style={{ borderColor: 'var(--border-strong)' }}>
                  <FolderKanban size={32} style={{ color: 'var(--ink-muted)' }} />
                  <p className="mt-3 text-[15px] font-medium" style={{ color: 'var(--ink)' }}>
                    This collection is empty
                  </p>
                  <p className="mt-1 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
                    Use the Collect button on any font in Discover or My Library to add it here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {activeCollection.items.map((item) => (
                    <CollectionItemCard
                      key={`${item.fontRefType}-${item.fontRefId}`}
                      item={item}
                      catalog={catalog}
                      libraryFonts={libraryFonts}
                      offlineMode={offlineMode}
                      onOpenStudio={() => onOpenStudio({ type: item.fontRefType, id: item.fontRefId })}
                      onInspect={() => onInspectRef({ type: item.fontRefType, id: item.fontRefId })}
                      onRemove={() => void onRemoveItem(activeCollection.id, item)}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <FolderKanban size={38} style={{ color: 'var(--accent)' }} />
            <h2 className="mt-4 font-editorial text-[24px] font-semibold" style={{ color: 'var(--ink)' }}>
              Organize typography by project
            </h2>
            <p className="mt-1.5 max-w-md text-[13px]" style={{ color: 'var(--ink-secondary)' }}>
              Group fonts from Discover and your local library into curated collections like Modern UI, Gaming Projects, Logos, or Pixel Fonts.
            </p>
            <button
              onClick={() => setEditing({ mode: 'create', name: '', description: '', color: '#C8553D' })}
              className="mt-5 cursor-pointer rounded-lg px-4 py-2 text-[13px] font-medium text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Create First Collection
            </button>
          </div>
        )}
      </div>

      {/* Create / Edit modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={(e) => void handleSaveModal(e)}
            className="ff-fade-in w-full max-w-sm rounded-xl border p-6"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', boxShadow: 'var(--shadow-md)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[16px] font-semibold" style={{ color: 'var(--ink)' }}>
              {editing.mode === 'create' ? 'New Collection' : 'Edit Collection'}
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  Name
                </label>
                <input
                  autoFocus
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="e.g. Modern UI"
                  className="w-full rounded-lg border px-3 py-2 text-[13px] outline-none"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  Description (optional)
                </label>
                <input
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder="Short note about this collection"
                  className="w-full rounded-lg border px-3 py-2 text-[13px] outline-none"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  Color Tag
                </label>
                <div className="flex gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setEditing({ ...editing, color: c })}
                      className="h-6 w-6 cursor-pointer rounded-full border-2"
                      style={{
                        backgroundColor: c,
                        borderColor: editing.color === c ? 'var(--ink)' : 'transparent',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="cursor-pointer rounded-lg border px-4 py-2 text-[13px] font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!editing.name.trim()}
                className="cursor-pointer rounded-lg px-4 py-2 text-[13px] font-medium text-white disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                {editing.mode === 'create' ? 'Create' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
