# Security Policy

## Reporting a Vulnerability

If you discover a security or privacy vulnerability in FontFoundry, please do **not** open a public issue with exploit details.

Instead, report it privately via [GitHub Security Advisories](https://github.com/Patatatat/FontFoundry/security/advisories/new) on the `Patatatat/FontFoundry` repository.

## Security & Privacy Architecture

FontFoundry enforces strict local-first security practices:

- **Renderer Isolation:** Electron runs with `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`. All filesystem and OS actions pass through a narrow, typed IPC preload bridge (`electron/preload.ts`).
- **Content Security Policy:** `index.html` restricts script execution to `'self'` and only allows external font stylesheets from Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`), which are completely suppressed when **Offline-Only Mode** is enabled.
- **Safe External Navigation:** Navigation inside the app window is blocked for untrusted origins; external links are validated against an `https://` allowlist before invoking the system browser.
- **User-Scoped Font Installation:** FontFoundry never writes to protected system font directories (`C:\Windows\Fonts`, `/System/Library/Fonts`, `/usr/share/fonts`), refuses to overwrite existing unmanaged font files, and only uninstalls fonts explicitly recorded as managed by FontFoundry.
- **Parameterized OS Integration:** Windows registry and GDI refresh commands pass font names and paths exclusively through environment variables rather than interpolated script strings.
- **Zero Telemetry:** No analytics, tracking scripts, external crash reporting, or accounts exist.
- **Secret & Path Hygiene:** Run `npm run privacy-scan` before committing to check for accidentally staged credentials, databases, or local usernames.
