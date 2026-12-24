---
name: docx-consulting-layout
description: |
  Generate publication-ready A4 consulting advisory, proposal, and HLD/LLD Word
  documents (.docx) using a composable docx-js layout library. Includes full-bleed
  editorial cover (far-left vertical accent bar + bottom-right motif) and 50/50
  gradient-spine chapter divider pages, Document Control table, TOC, KPI metric
  strip, zebra data tables, semantic GA status pills, LƯU Ý / ẨN DỤ callout boxes,
  code blocks, figure captions, grouped references, and Title | PAGE / NUMPAGES
  footers. Use whenever creating a formatted .docx technical proposal, advisory
  brief, or architecture deliverable.
---

# Consulting Advisory DOCX Layout

Build clean, A4 publication-ready `.docx` deliverables using the bundled `docx-js`
builder library at `lib/layout.js` (relative to this skill directory).

- **Pair with `vi-tech-doc-voice` + `humanizer`** whenever the deliverable is a
  Vietnamese technical document.
- **Zero external image/Python dependencies:** `lib/layout.js` generates the cover's
  full-height vertical left accent bar, bottom-right geometric corner motif, and
  section-break vertical gradient spine in pure Node (`zlib`). Override any slot with
  custom image paths via `createTheme()`.
- **Vietnamese spellcheck hygiene:** defaults to `lang: "vi-VN"` in `docDefaults`
  (override with `lang: "en-US"` for English deliverables).

## Design System Defaults

| Element | Default |
|---|---|
| Page | A4 Portrait (`210 × 297 mm`), content margins `0.67"` top/bottom, `1.0"` left/right |
| Editorial Cover | Pure white full-bleed (`0` margins), floating far-left 4-segment vertical bar + short horizontal tick + floating bottom-right motif + `1pt` trailing paragraph |
| Section Break | Pure white full-bleed 50/50 split (`5893 \| 120 \| 5893` DXA), top-left icon/monogram, thin vertical gradient spine, bottom-weighted regular-weight `76pt` number + `26pt` title + muted summary |
| Primary / Deep Accent | `#1A73E8` (H1/H2, table headers, KPI top rule) · `#174EA6` (H3) |
| Neutrals | Ink `#202124` · Body `#3C4043` · Muted `#5F6368` · Surface `#F8F9FA` · Tint `#E8F0FE` · Code `#F1F3F4` |
| Semantic Status Pills | `ga` (`#E6F4EA`/`#137333`) · `preview` (`#FEF7E0`/`#B06000`) · `risk` (`#FCE8E6`/`#C5221F`) |
| Typography | `Arial` (sans) + `Consolas` (mono) — overridable via `fontSans` / `fontMono` |

## Component API (`lib/layout.js`)

Require the library directly from this skill's directory (its local `node_modules`
already includes `docx`):

```js
const L = require("/Users/macos/.pi/agent/skills/docx-consulting-layout/lib/layout.js");
```

| Helper | Purpose |
|---|---|
| `createTheme(overrides)` | Customize `primary`, `primaryDark`, `accentBar`, `spineColors`, `fontSans`, `fontMono`, `lang`, `consultantName`, `monogram`, `clientName`, `footerTitle`, `logoPath`, `iconPath`, `coverGraphicPath`, `leftBarPath`, `dividerSpinePath`, `showCoverMotif` |
| `buildCoverSection({ theme, eyebrow, title, subtitle, preparedFor, metaLines })` | Full-bleed editorial A4 cover page (never spills onto page 2) |
| `buildChapterDividerSection({ theme, number, title, summary })` | Full-bleed 50/50 section divider (`01`, `02`, …) with center vertical gradient spine |
| `buildContentSection({ theme, children, footerTitle })` | Standard-margin A4 section with `Title \| PAGE / NUMPAGES` footer |
| `docControlTable({ theme, version, date, consultant, scope })` | 4-column Document Control table |
| `tocBlock({ theme, title })` | Auto-updating Table of Contents (`Heading 1–3`) |
| `kpiStrip({ theme, items })` | 3–4 KPI cards (`{ value, label, detail }`) separated by clean gutters |
| `h1 / h2 / h3(text, theme)` | Styled headings (`keepNext: true`, registered for TOC) |
| `p(text, theme, opts)` | Body paragraph supporting inline `**bold**` and `` `code` `` |
| `bullet(leadBold, text, theme, level)` | Real OOXML bullet item with optional bold lead-in |
| `numbered(leadBold, text, theme, level)` | Real OOXML numbered item with optional bold lead-in |
| `dataTable({ theme, headers, rows, colRatios, statusCol })` | Blue uppercase header + zebra rows + optional semantic status column (`statusCol` 0-based index) |
| `calloutBox({ theme, label, body, variant })` | Shaded 1×1 callout with 3pt left bar (`variant`: `"info"`, `"warn"`, `"danger"`, `"success"`) |
| `codeBlock({ theme, language, code })` | Shaded `#F1F3F4` code box with language badge and monospace lines |
| `figureBlock({ theme, imagePath, widthPx, heightPx, label, caption, source })` | Centered image + bold caption + italic `Source:` line |
| `referencesList({ theme, groups })` | Category-grouped clickable hyperlinks (`[{ category, links: [{ label, url }] }]`) |
| `createDocument({ theme, sections })` + `saveDocx(doc, outPath)` | Assemble and write `.docx` with `updateFields: true` |

## Minimal Starter Script

See [examples/sample-advisory.js](examples/sample-advisory.js) for a complete
working Vietnamese advisory deliverable exercising every component.

## Verification Checklist

1. Run the generator script (`node build.js`).
2. Verify XML/ZIP integrity (all `.xml`/`.rels` well-formed, `0` ZIP directory entries, `0` solid table shadings).
3. Open in Microsoft Word or Google Docs to confirm exact pagination (Cover = 1 page, each Chapter Divider = 1 page, no stray blank pages).
