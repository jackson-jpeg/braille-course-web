# Self-hosted fonts

Loaded by `app/layout.tsx` with `next/font/local`, so builds never fetch from Google
(on 2026-11-26 two builds failed when Google served Caveat as extensionless links).

Latin subsets as served by Google Fonts on 2026-11-27 (css2 API, woff2):

| File                                  | Family               | Axis                       |
| ------------------------------------- | -------------------- | -------------------------- |
| `outfit-latin.woff2`                  | Outfit v15           | wght 300 to 700 (variable) |
| `dm-serif-display-latin.woff2`        | DM Serif Display v17 | 400 normal                 |
| `dm-serif-display-italic-latin.woff2` | DM Serif Display v17 | 400 italic                 |
| `caveat-latin.woff2`                  | Caveat v23           | wght 500 to 600 (variable) |

`dm-serif-display-regular.ttf` (DM Serif Display, 400, from github.com/google/fonts `ofl/dmserifdisplay`,
2026-12-05) is for the share cards only (`lib/og-card.tsx`): the image renderer reads TTF, not woff2.

All three families are licensed under the SIL Open Font License 1.1
(https://openfontlicense.org), which allows bundling and self-hosting.
