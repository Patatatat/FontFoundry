import React from 'react';
import {
  Columns2,
  Compass,
  FolderKanban,
  HardDriveDownload,
  Library,
  Moon,
  Settings,
  Sun,
  Type,
  Upload,
  WifiOff,
} from 'lucide-react';
import type { NavSection } from '@shared/types';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onImportClick: () => void;
  libraryCount: number;
  compareCount: number;
  collectionsCount: number;
  installedCount: number;
  resolvedTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  offlineMode: boolean;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ size?: number; strokeWidth?: number }> }> = [
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'studio', label: 'Preview Studio', icon: Type },
  { id: 'compare', label: 'Compare', icon: Columns2 },
  { id: 'library', label: 'My Library', icon: Library },
  { id: 'collections', label: 'Collections', icon: FolderKanban },
  { id: 'installed', label: 'Installed Fonts', icon: HardDriveDownload },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  onImportClick,
  libraryCount,
  compareCount,
  collectionsCount,
  installedCount,
  resolvedTheme,
  onToggleTheme,
  offlineMode,
}) => {
  const badges: Partial<Record<NavSection, number>> = {
    compare: compareCount,
    library: libraryCount,
    collections: collectionsCount,
    installed: installedCount,
  };

  return (
    <aside
      className="flex h-full w-[232px] shrink-0 flex-col border-r"
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderColor: 'var(--border)',
      }}
    >
      {/* Brand mark */}
      <div className="flex items-center gap-3 px-5 pt-6 pb-5">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: '#141413' }}
        >
          <span
            className="font-editorial text-[19px] font-bold leading-none tracking-tight"
            style={{ color: '#F7F6F3' }}
          >
            F
          </span>
          <span
            className="ml-0.5 mt-2 h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: 'var(--accent)' }}
          />
        </div>
        <div className="min-w-0">
          <div className="truncate text-[15px] font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
            FontFoundry
          </div>
          <div className="text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
            Open Type Studio
          </div>
        </div>
      </div>

      {/* Primary Import CTA */}
      <div className="px-3.5 pb-4">
        <button
          onClick={onImportClick}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors"
          style={{
            backgroundColor: 'var(--accent)',
            color: '#FFFFFF',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--accent-hover)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--accent)';
          }}
        >
          <Upload size={15} strokeWidth={2} />
          <span>Import Fonts</span>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeSection === id;
          const badge = badges[id];
          return (
            <button
              key={id}
              onClick={() => onSelectSection(id)}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium transition-colors"
              style={{
                backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                color: active ? 'var(--ink)' : 'var(--ink-secondary)',
                boxShadow: active ? 'var(--shadow-sm)' : 'none',
                border: active ? '1px solid var(--border)' : '1px solid transparent',
              }}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon
                  size={16}
                  strokeWidth={active ? 2 : 1.75}
                />
                <span>{label}</span>
              </span>
              {typeof badge === 'number' && badge > 0 && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                    color: active ? 'var(--accent)' : 'var(--ink-secondary)',
                  }}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer status + theme switcher */}
      <div
        className="space-y-2 border-t px-4 py-3.5"
        style={{ borderColor: 'var(--border)' }}
      >
        {offlineMode && (
          <div
            className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium"
            style={{ backgroundColor: 'var(--warn-soft)', color: 'var(--warn)' }}
          >
            <WifiOff size={12} />
            <span>Offline-Only Mode</span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
            100% Local &amp; Private
          </span>
          <button
            onClick={onToggleTheme}
            title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border transition-colors"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border)',
              color: 'var(--ink-secondary)',
            }}
          >
            {resolvedTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </div>
    </aside>
  );
};
