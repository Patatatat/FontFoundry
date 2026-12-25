# Contributing to FontFoundry

Thank you for your interest in contributing to **FontFoundry**! Everything in this project is free, open source, and privacy-first.

## Ground Rules

- **Open-source dependencies only.** Do not add proprietary SDKs, paid APIs, telemetry, analytics, or services requiring user accounts.
- **Honest font metadata.** Never invent designer, foundry, license, or character-set metadata when a font file omits it.
- **Respect font licenses.** Never commit proprietary or redistributable-restricted font files to this repository.
- **Protect user privacy.** Never commit local databases (`*.sqlite`), personal font folders, API keys, or machine-specific paths.

## Development Setup

1. Fork and clone `https://github.com/Patatatat/FontFoundry`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build and launch:
   ```bash
   npm start
   ```
4. Before submitting a pull request, run all checks:
   ```bash
   npm run typecheck
   npm test
   npm run build
   npm run privacy-scan
   ```

## Commit Style

Use clear, concise conventional commits:

- `feat:` new user-facing feature
- `fix:` bug fix
- `docs:` documentation or GitHub Pages updates
- `test:` automated tests
- `chore:` tooling, CI, or maintenance

## Reporting Bugs & Requesting Features

Open an issue on [GitHub Issues](https://github.com/Patatatat/FontFoundry/issues) with:
- Operating system and FontFoundry version
- Steps to reproduce
- Expected vs. actual behavior
- Any relevant error message (please redact personal file paths or usernames)

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
