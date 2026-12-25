import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  FolderPlus,
  HardDriveDownload,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { sanitizeDisplayPath } from '@shared/fontUtils';
import type { Collection, FontRefType, ImportResult, LibraryFont } from '@shared/types';

/* ---------- Toast Notification ---------- */
export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export const ToastStack: React.FC<{ toasts: ToastMessage[]; onDismiss: (id: string) => void }> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed right-5 bottom-5 z-50 flex flex-col gap-2">
      {toasts.map((t) => {
        const bg =
          t.tone === 'success'
            ? 'var(--ok-soft)'
            : t.tone === 'error'
              ? 'var(--danger-soft)'
              : 'var(--bg-elevated)';
        const color =
          t.tone === 'success' ? 'var(--ok)' : t.tone === 'error' ? 'var(--danger)' : 'var(--ink)';
        return (
          <div
            key={t.id}
            className="ff-fade-in flex max-w-sm items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-[13px] font-medium"
            style={{
              backgroundColor: bg,
              color,
              borderColor: 'var(--border)',
              boxShadow: 'var(--shadow-md)',
            }}
          >
            {t.tone === 'success' ? (
              <CheckCircle2 size={15} className="shrink-0" />
            ) : t.tone === 'error' ? (
              <AlertCircle size={15} className="shrink-0" />
            ) : null}
            <span className="flex-1">{t.text}</span>
            <button
              onClick={() => onDismiss(t.id)}
              className="cursor-pointer opacity-70 hover:opacity-100"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};

/* ---------- Install / Uninstall Confirmation Modal ---------- */
interface InstallConfirmModalProps {
  mode: 'install' | 'uninstall';
  font: LibraryFont;
  targetDir: string;
  platform: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const InstallConfirmModal: React.FC<InstallConfirmModalProps> = ({
  mode,
  font,
  targetDir,
  platform,
  busy,
  onCancel,
  onConfirm,
}) => {
  const isInstall = mode === 'install';
  const displayPath = sanitizeDisplayPath(
    isInstall ? targetDir : font.installedRecord?.installedPath ?? targetDir,
    platform
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }}
      onClick={onCancel}
    >
      <div
        className="ff-fade-in w-full max-w-md rounded-xl border p-6"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border)',
          boxShadow: 'var(--shadow-md)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg"
              style={{
                backgroundColor: isInstall ? 'var(--accent-soft)' : 'var(--danger-soft)',
                color: isInstall ? 'var(--accent)' : 'var(--danger)',
              }}
            >
              {isInstall ? <HardDriveDownload size={20} /> : <Trash2 size={20} />}
            </div>
            <div>
              <h3 className="text-[16px] font-semibold" style={{ color: 'var(--ink)' }}>
                {isInstall ? 'Install font on system' : 'Uninstall font from system'}
              </h3>
              <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                User-scoped operation · System fonts are never modified
              </p>
            </div>
          </div>
          <button onClick={onCancel} className="cursor-pointer" style={{ color: 'var(--ink-muted)' }}>
            <X size={18} />
          </button>
        </div>

        <div
          className="mt-5 space-y-2 rounded-lg border p-3.5 text-[13px]"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div className="flex justify-between gap-2">
            <span style={{ color: 'var(--ink-muted)' }}>Font</span>
            <span className="font-medium text-right" style={{ color: 'var(--ink)' }}>{font.name}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span style={{ color: 'var(--ink-muted)' }}>Format</span>
            <span className="font-code text-[12px]" style={{ color: 'var(--ink)' }}>
              {font.format.toUpperCase()}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span style={{ color: 'var(--ink-muted)' }}>License</span>
            <span className="text-right" style={{ color: 'var(--ink)' }}>
              {font.license ?? 'Not specified'}
            </span>
          </div>
          <div className="flex flex-col gap-1 pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
            <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              {isInstall ? 'Destination (user fonts directory)' : 'Installed location'}
            </span>
            <span className="font-code break-all text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
              {displayPath}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
          <ShieldCheck size={15} className="mt-0.5 shrink-0" style={{ color: 'var(--ok)' }} />
          <span>
            {isInstall
              ? 'FontFoundry installs fonts solely to your current user profile without modifying protected OS directories.'
              : 'The font will be unregistered and removed from your user fonts folder. Your copy in My Library will remain safely preserved.'}
          </span>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            onClick={onCancel}
            disabled={busy}
            className="cursor-pointer rounded-lg border px-4 py-2 text-[13px] font-medium"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--ink-secondary)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className="cursor-pointer rounded-lg px-4 py-2 text-[13px] font-medium text-white disabled:opacity-60"
            style={{ backgroundColor: isInstall ? 'var(--accent)' : 'var(--danger)' }}
          >
            {busy ? (isInstall ? 'Installing…' : 'Uninstalling…') : isInstall ? 'Install Font' : 'Uninstall Font'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------- Add to Collection Modal ---------- */
interface AddToCollectionModalProps {
  fontName: string;
  fontRefType: FontRefType;
  fontRefId: string;
  collections: Collection[];
  onToggle: (collectionId: string, currentlyIncluded: boolean) => Promise<void>;
  onCreateAndAdd: (name: string) => Promise<void>;
  onClose: () => void;
}

export const AddToCollectionModal: React.FC<AddToCollectionModalProps> = ({
  fontName,
  fontRefType,
  fontRefId,
  collections,
  onToggle,
  onCreateAndAdd,
  onClose,
}) => {
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    setCreating(true);
    try {
      await onCreateAndAdd(trimmed);
      setNewName('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }}
      onClick={onClose}
    >
      <div
        className="ff-fade-in w-full max-w-sm rounded-xl border p-5"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border)',
          boxShadow: 'var(--shadow-md)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>
              Add to collection
            </h3>
            <p className="truncate text-[12px]" style={{ color: 'var(--ink-muted)' }}>
              {fontName}
            </p>
          </div>
          <button onClick={onClose} className="cursor-pointer" style={{ color: 'var(--ink-muted)' }}>
            <X size={18} />
          </button>
        </div>

        <div className="max-h-60 space-y-1.5 overflow-y-auto py-2">
          {collections.length === 0 ? (
            <p className="py-6 text-center text-[13px]" style={{ color: 'var(--ink-muted)' }}>
              No collections yet. Create one below.
            </p>
          ) : (
            collections.map((col) => {
              const included = col.items.some(
                (i) => i.fontRefType === fontRefType && i.fontRefId === fontRefId
              );
              return (
                <button
                  key={col.id}
                  onClick={() => void onToggle(col.id, included)}
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-[13px] transition-colors"
                  style={{
                    borderColor: included ? 'var(--accent)' : 'var(--border)',
                    backgroundColor: included ? 'var(--accent-soft)' : 'var(--bg)',
                    color: 'var(--ink)',
                  }}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: col.color }}
                    />
                    <span className="truncate font-medium">{col.name}</span>
                  </span>
                  {included && <Check size={15} style={{ color: 'var(--accent)' }} />}
                </button>
              );
            })
          )}
        </div>

        <form onSubmit={(e) => void handleCreate(e)} className="mt-3 flex gap-2 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New collection name…"
            className="flex-1 rounded-lg border px-3 py-1.5 text-[13px] outline-none"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          />
          <button
            type="submit"
            disabled={creating || !newName.trim()}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-white disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <FolderPlus size={14} />
            <span>Add</span>
          </button>
        </form>
      </div>
    </div>
  );
};

/* ---------- Import Report Modal ---------- */
export const ImportReportModal: React.FC<{ report: ImportResult; onClose: () => void }> = ({
  report,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }}
      onClick={onClose}
    >
      <div
        className="ff-fade-in w-full max-w-md rounded-xl border p-6"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border)',
          boxShadow: 'var(--shadow-md)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3">
          <h3 className="text-[16px] font-semibold" style={{ color: 'var(--ink)' }}>
            Import Summary
          </h3>
          <button onClick={onClose} className="cursor-pointer" style={{ color: 'var(--ink-muted)' }}>
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-lg border p-3" style={{ backgroundColor: 'var(--ok-soft)', borderColor: 'transparent' }}>
            <div className="text-xl font-semibold tabular-nums" style={{ color: 'var(--ok)' }}>
              {report.imported.length}
            </div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--ok)' }}>Imported</div>
          </div>
          <div className="rounded-lg border p-3" style={{ backgroundColor: 'var(--warn-soft)', borderColor: 'transparent' }}>
            <div className="text-xl font-semibold tabular-nums" style={{ color: 'var(--warn)' }}>
              {report.duplicates.length}
            </div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--warn)' }}>Duplicates</div>
          </div>
          <div className="rounded-lg border p-3" style={{ backgroundColor: 'var(--danger-soft)', borderColor: 'transparent' }}>
            <div className="text-xl font-semibold tabular-nums" style={{ color: 'var(--danger)' }}>
              {report.failed.length}
            </div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--danger)' }}>Skipped</div>
          </div>
        </div>

        {report.failed.length > 0 && (
          <div className="mt-4 max-h-40 space-y-1.5 overflow-y-auto">
            <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--ink-muted)' }}>
              Issues
            </div>
            {report.failed.map((f, idx) => (
              <div
                key={`${f.fileName}-${idx}`}
                className="rounded-lg border p-2.5 text-[12px]"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <div className="font-medium" style={{ color: 'var(--danger)' }}>{f.fileName}</div>
                <div style={{ color: 'var(--ink-secondary)' }}>{f.reason}</div>
              </div>
            ))}
          </div>
        )}

        {report.duplicates.length > 0 && (
          <div className="mt-3 text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
            Already in library: {report.duplicates.map((d) => d.fileName).join(', ')}
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="cursor-pointer rounded-lg px-4 py-2 text-[13px] font-medium text-white"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
