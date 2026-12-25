# FontFoundry

> An open-source, privacy-first cross-platform desktop application for discovering, previewing, comparing, organizing, and installing fonts.

[![License: MIT](https://img.shields.io/badge/License-MIT-C8553D.svg)](LICENSE)
[![CI](https://github.com/Patatatat/FontFoundry/actions/workflows/ci.yml/badge.svg)](https://github.com/Patatatat/FontFoundry/actions/workflows/ci.yml)
[![Website](https://img.shields.io/badge/Docs-GitHub%20Pages-141413.svg)](https://patatatat.github.io/FontFoundry/)

FontFoundry combines the speed of a professional type specimen catalog, an interactive typography preview studio, a side-by-side comparison workspace, and a safe user-scoped native font manager — running locally on your computer with zero accounts, zero telemetry, and zero paid services.

---

## Screenshots

| Discover (Light) | Discover (Dark) |
| :---: | :---: |
| ![FontFoundry Discover Light](docs/screenshots/discover-light.png) | ![FontFoundry Discover Dark](docs/screenshots/discover-dark.png) |

| Preview Studio | Side-by-Side Compare |
| :---: | :---: |
| ![FontFoundry Preview Studio](docs/screenshots/preview-studio.png) | ![FontFoundry Compare](docs/screenshots/compare.png) |

| Personal Library & Font Info | Installed Fonts Manager |
| :---: | :---: |
| ![FontFoundry Library and Info](docs/screenshots/library-and-info.png) | ![FontFoundry Installed Fonts](docs/screenshots/installed-fonts.png) |

---

## Features

- **Discover** — Explore 60+ curated, verified open-license typefaces (OFL-1.1, Apache-2.0, UFL-1.0) with live preview text, font size slider, category pills, license & tag filters, sorting, grid/list layouts, and optional user-triggered sync from the free Fontsource catalog. Download any discovered font directly as a local `.ttf` into your library.
- **Preview Studio** — Interactive typography workbench with four modes: **Specimen**, **Waterfall (Type Scale)**, **Multi-Font Stack**, and **Glyph Map**. Adjust font size (`12–148px`), weight, italic style, letter spacing, line height, letter case (`Normal` / `UPPER` / `lower` / `Title`), alignment, and ink/paper color swatches.
- **Compare** — Evaluate up to 4 fonts side by side (or stacked) with synchronized preview text and spacing controls, per-font weight/style overrides, and a structured metadata comparison matrix.
- **My Library** — Drag and drop or import local `.ttf`, `.otf`, `.woff`, and `.woff2` files and folders. Binary magic-byte validation, SHA-256 deduplication, SQLite metadata storage, favorites, search, multi-facet filtering, and clear badges distinguishing **OS-installable** fonts (`TTF`/`OTF`) from **web preview only** formats (`WOFF`/`WOFF2`).
- **Collections** — Organize catalog and local fonts into color-coded project collections (e.g., *Modern UI*, *Gaming Projects*, *Minimalist*, *Pixel Fonts*, *Logos*, *Personal Favorites*). Create, rename, edit, delete, and launch any collection directly into Compare.
- **Installed Fonts Manager** — Safe, user-scoped native font installation and removal with explicit confirmation dialogs, installation status tracking, read-only system font inspection, and automatic reconciliation against disk. Protected system font directories are never modified.
- **Font Information Panel** — Inspect font family, designer, foundry, classification, available weights/styles, glyph count, file size, character sets, license, original source, and installation status. Missing metadata is shown honestly as *Not specified* — never invented.
- **Privacy & Offline Mode** — Zero analytics, zero telemetry, zero cloud accounts, and zero uploads. Enable **Offline-Only Mode** in Settings to prevent every external request. Export/import collections & settings as clean local JSON backups containing no local file paths.

---

## Platform Support Status

| Platform | Native Install Target | Verification Status |
| :--- | :--- | :--- |
| **Windows (x64)** | `%LOCALAPPDATA%\Microsoft\Windows\Fonts` + `HKCU\...\Fonts` | **Runtime tested** (real install/registry/uninstall verified) & NSIS/portable `.exe` built locally |
| **Linux (x64)** | `~/.local/share/fonts/FontFoundry` + `fc-cache` | Implemented, unit-tested with mocked FS/runner, AppImage & `.deb` built via GitHub Actions CI |
| **macOS (x64 / arm64)** | `~/Library/Fonts/FontFoundry` | Implemented, path-scoped & unit-tested, `.dmg` built via GitHub Actions CI |

> We do not claim a platform feature was runtime-tested on hardware we did not test it on. Windows native installation, uninstallation, and executable builds were verified directly on Windows. Linux and macOS packages are produced automatically in CI via GitHub Actions.

---

## Installation

### Download Release (Windows)

Download the latest release from [GitHub Releases](https://github.com/Patatatat/FontFoundry/releases):

- **`FontFoundry-Setup-1.0.0.exe`** — Standard per-user Windows installer (NSIS)
- **`FontFoundry-1.0.0-portable.exe`** — Standalone portable executable (no install required)

### Build & Run from Source

**Prerequisites:**
- Node.js 20 or newer (tested with Node 22)
- npm 10+
- Git

```bash
git clone https://github.com/Patatatat/FontFoundry.git
cd FontFoundry
npm install
npm start
```

Available scripts:

```bash
npm run build        # Build React renderer + Electron main/preload
npm run typecheck    # Strict TypeScript checks across renderer & main
npm test             # Run automated Vitest suite
npm run privacy-scan # Scan tracked files for secrets, tokens, or local paths
npm run dist:win     # Package Windows NSIS installer + portable exe
npm run dist:linux   # Package Linux AppImage + deb
npm run dist:mac     # Package macOS dmg
```

See [docs/BUILDING.md](docs/BUILDING.md) for detailed packaging instructions.

---

## Architecture & Open-Source Stack

Every runtime and development dependency is free and open source (MIT, Apache-2.0, ISC, or OFL-1.1):

- **Electron** (`MIT`) — Cross-platform desktop shell with `contextIsolation: true`, `nodeIntegration: false`, and renderer `sandbox: true`
- **React 19 + TypeScript + Vite** (`MIT` / `Apache-2.0`) — Fast, maintainable UI layer
- **Tailwind CSS v4** (`MIT`) — Clean themeable styling with Light and Dark editorial palettes
- **sql.js** (`MIT`) — Embedded WebAssembly SQLite database stored locally with atomic writes
- **opentype.js** (`MIT`) + **wawoff2** (`Apache-2.0`) — Binary TTF, OTF, WOFF, and WOFF2 parsing and decompression
- **@fontsource/inter**, **@fontsource/fraunces**, **@fontsource/jetbrains-mono** (`OFL-1.1` / `MIT`) — Locally bundled UI typography
- **Lucide React** (`ISC`) — Clean icon set
- **Vitest** (`MIT`) — Automated unit & integration tests
- **electron-builder** (`MIT`) — Cross-platform installers

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) for full details.

---

## Privacy & Security

- All personal fonts, SQLite databases, favorites, and collections stay strictly on your local disk.
- No personal font files are ever uploaded.
- No telemetry, tracking scripts, crash reporters, or accounts exist.
- External links open only after strict `https://` allowlist validation.
- Displayed file paths automatically redact OS usernames (`%LOCALAPPDATA%`, `%APPDATA%`, `~`).
- See [SECURITY.md](SECURITY.md) for reporting vulnerabilities and safety guardrails.

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

FontFoundry is licensed under the [MIT License](LICENSE). Individual fonts discovered or imported retain their own original licenses — see [docs/FONT_LICENSING.md](docs/FONT_LICENSING.md).
