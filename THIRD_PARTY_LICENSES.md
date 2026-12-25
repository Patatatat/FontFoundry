# Third-Party Open-Source Licenses

FontFoundry is built exclusively with free and open-source software. Below are the direct runtime and build dependencies and their licenses.

## Runtime Dependencies

| Package | License | Purpose |
| :--- | :--- | :--- |
| `react` | MIT | UI component framework |
| `react-dom` | MIT | DOM rendering |
| `lucide-react` | ISC | Icon library |
| `sql.js` | MIT | Embedded WebAssembly SQLite3 database |
| `opentype.js` | MIT | Binary TTF / OTF / WOFF font parser |
| `wawoff2` | Apache-2.0 | WOFF2 decompression |
| `@fontsource/inter` | OFL-1.1 / MIT | Locally bundled UI typeface |
| `@fontsource/fraunces` | OFL-1.1 / MIT | Locally bundled editorial display typeface |
| `@fontsource/jetbrains-mono` | OFL-1.1 / MIT | Locally bundled monospace typeface |

## Development & Packaging Dependencies

| Package | License | Purpose |
| :--- | :--- | :--- |
| `electron` | MIT | Cross-platform desktop application runtime |
| `electron-builder` | MIT | Windows, Linux, and macOS packaging |
| `vite` | MIT | Frontend build tool |
| `@vitejs/plugin-react` | MIT | React plugin for Vite |
| `tailwindcss` / `@tailwindcss/vite` | MIT | Utility-first CSS framework |
| `typescript` | Apache-2.0 | Static type checker and compiler |
| `vitest` | MIT | Automated test runner |
| `@types/*` | MIT | TypeScript declaration files |

## Font Catalog Sources

- Curated entries in `src/shared/catalog.ts` reference verified open-license fonts hosted by [Google Fonts](https://fonts.google.com/) and [Fontsource](https://fontsource.org/) under `OFL-1.1`, `Apache-2.0`, or `UFL-1.0`.
- No font binaries from the Google Fonts catalog are redistributed inside the FontFoundry repository. Users fetch them directly from upstream only when they choose to preview online or click **Get TTF**.
