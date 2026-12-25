# Changelog

All notable changes to FontFoundry are documented in this file. Format loosely follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-25

### Added
- Complete cross-platform desktop application built with Electron, React 19, TypeScript, Tailwind CSS v4, and embedded SQLite (`sql.js`).
- **Discover** workspace with 60+ curated open-license fonts (OFL-1.1, Apache-2.0, UFL-1.0), live specimen text, size slider, category/license/tag filters, sorting, grid/list toggle, optional Fontsource catalog sync, and direct TTF download to local library.
- **Preview Studio** with Specimen, Waterfall (Type Scale), Multi-Font Stack, and Glyph Map modes plus font size, weight, italic, letter spacing, line height, letter case, alignment, and custom color swatches.
- **Compare** workspace supporting up to 4 fonts side by side or stacked with synchronized preview settings and a metadata comparison matrix.
- **My Library** with drag-and-drop and dialog import for TTF, OTF, WOFF, and WOFF2 files/folders, binary magic-byte validation, SHA-256 deduplication, multi-facet filtering, favorites, and clear OS-installable vs. web-only badges.
- **Collections** manager with create, rename, edit, delete, color tags, quick starter templates, and one-click Compare launch.
- **Installed Fonts** manager with safe user-scoped native installation and removal (`%LOCALAPPDATA%\Microsoft\Windows\Fonts` + HKCU on Windows, `~/Library/Fonts/FontFoundry` on macOS, `~/.local/share/fonts/FontFoundry` on Linux), read-only system font inspection, confirmation dialogs, and disk reconciliation.
- **Settings** page with Light/Dark/System themes, Offline-Only Mode, confirmation toggles, sanitized data paths, JSON backup export/import, and third-party license disclosure.
- **Font Information Drawer** displaying verified/parsed metadata honestly without inventing missing fields.
- Automated Vitest suite (18 tests) covering binary parsing, WOFF2 decompression, SQLite restart persistence, installer safety guardrails, filtering, and path redaction.
- Real Windows native font install/registry/uninstall verification.
- Windows NSIS installer (`FontFoundry-Setup-1.0.0.exe`) and portable executable (`FontFoundry-1.0.0-portable.exe`).
- GitHub Actions CI, GitHub Pages deployment, and cross-platform release workflows.
