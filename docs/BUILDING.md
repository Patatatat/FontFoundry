# Building FontFoundry

## Prerequisites

- **Node.js** 20+ (tested on Node 22)
- **npm** 10+
- **Git**

No Rust toolchain, paid code-signing certificate, or cloud backend is required.

## Running from Source

```bash
git clone https://github.com/Patatatat/FontFoundry.git
cd FontFoundry
npm install
npm start
```

## Building Executables & Installers

### Windows (NSIS Installer + Portable `.exe`)

```bash
npm run dist:win
```

Outputs in `release/`:
- `FontFoundry-Setup-1.0.0.exe` (per-user NSIS installer)
- `FontFoundry-1.0.0-portable.exe` (standalone executable)

> **Note:** On Windows, unsigned community builds set `win.signAndEditExecutable: false` in `electron-builder.yml` so packaging works without paid certificates or elevated symlink privileges. Windows SmartScreen may display a standard "unknown publisher" prompt when running unsigned open-source binaries.

### Linux (AppImage + `.deb`)

```bash
npm run dist:linux
```

Outputs in `release/`:
- `FontFoundry-1.0.0-x86_64.AppImage`
- `FontFoundry-1.0.0-amd64.deb`

### macOS (`.dmg`)

```bash
npm run dist:mac
```

Outputs in `release/`:
- `FontFoundry-1.0.0-x64.dmg`
- `FontFoundry-1.0.0-arm64.dmg`

## Regenerating App Icons

FontFoundry includes a zero-dependency pure-Node icon generator:

```bash
npm run icons
```

This writes `build/icon.svg`, `build/icon.png` (512×512), and `build/icon.ico` (16/32/48/64/256 multi-size).
