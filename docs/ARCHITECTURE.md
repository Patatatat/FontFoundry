# FontFoundry Architecture

## Process Separation

FontFoundry follows Electron's hardened multi-process architecture:

```
┌──────────────────────────────────────────────────────────┐
│  Renderer Process (React 19 + TypeScript + Tailwind v4)  │
│  contextIsolation: true | nodeIntegration: false         │
│  sandbox: true                                           │
│  - 7 Workspaces: Discover, Studio, Compare, Library,     │
│    Collections, Installed Fonts, Settings                │
│  - Live FontFace rendering for local & catalog fonts     │
└──────────────────────────┬───────────────────────────────┘
                           │ Typed IPC (contextBridge)
┌──────────────────────────▼───────────────────────────────┐
│  Preload Bridge (electron/preload.ts)                    │
│  Exposes window.fontFoundry with strict typed methods    │
└──────────────────────────┬───────────────────────────────┘
                           │
┌──────────────────────────▼───────────────────────────────┐
│  Main Process (electron/main.ts + services/)             │
│  - database.ts       SQLite via sql.js (atomic writes)   │
│  - fontParser.ts     TTF/OTF/WOFF/WOFF2 magic & metadata │
│  - libraryManager.ts Import, SHA-256 dedupe, download    │
│  - fontInstaller.ts  User-scoped Win/macOS/Linux install │
│  - catalogSync.ts    Optional Fontsource open-lic sync   │
└──────────────────────────────────────────────────────────┘
```

## Storage & Data Persistence

All user state lives inside Electron's `app.getPath('userData')`:

- `fontfoundry.sqlite` — Embedded SQLite3 database saved atomically (`.tmp` write + rename) on every mutation.
- `library-fonts/` — Content-addressed copies of imported and downloaded font files (named `<slug>-<hash8>.<ext>`).

### Database Schema

- `library_fonts` — Imported font metadata with `UNIQUE(sha256)` deduplication.
- `installed_fonts` — Tracking table for FontFoundry-managed OS installations (`managed_by_fontfoundry = 1`).
- `collections` & `collection_items` — User collections referencing either `catalog` or `library` fonts with `ON DELETE CASCADE`.
- `catalog_favorites` — Saved catalog font IDs.
- `catalog_cache` — Optional cached results from Fontsource open-license sync.
- `settings` — Key-value JSON settings (`theme`, `offlineMode`, confirmation toggles, preview defaults).

## Honest Metadata & Privacy

- `fontParser.ts` reads `name`, `OS/2`, `head`, and `post` tables via `opentype.js` (decompressing WOFF2 first via `wawoff2`). Any missing field stays `null` and renders as `Not specified`.
- `sanitizeDisplayPath()` in `src/shared/fontUtils.ts` redacts OS usernames from every path rendered in the UI.
- JSON backup exports explicitly exclude local file paths.
