# Font Licensing Guide

FontFoundry strictly separates **application licensing** from **individual font licensing**:

- The FontFoundry **application source code** is licensed under the **MIT License**.
- Every **font** discovered or imported has its **own license**. Always review a font's license before embedding, redistributing, or using it commercially.

## Curated Catalog Policy

FontFoundry's built-in catalog and optional Fontsource sync only include fonts carrying verified OSI-approved or SIL open font licenses:

- **SIL Open Font License 1.1 (`OFL-1.1`)** — Free for personal and commercial use, embedding, and modification, subject to OFL terms (e.g., Reserved Font Names and no standalone resale of the font file).
- **Apache License 2.0 (`Apache-2.0`)** — Permissive license allowing commercial use and redistribution with notice preservation.
- **Ubuntu Font Licence 1.0 (`UFL-1.0`)** — Free to use, study, modify, and redistribute with licence terms.

## Imported Local Fonts

Do **not** assume every freely downloadable font online is open source. When you import local font files:

- FontFoundry reads the `license` and `licenseURL` entries directly from the font's OpenType `name` table.
- If a font omits license metadata, FontFoundry displays `Not specified` and never guesses.
- Imported personal fonts remain strictly local on your machine and are never uploaded or redistributed.
