# Pathfinder — Brand & Logo Usage Guide

## 1. Concept — "Detour"
Two architectural obstacle blocks carve a stepped shortest-path corridor in negative space, routing from the **Start** circle (bottom-left) to the **Goal** beacon (top-right). Built on a strict 256×256 Swiss geometric grid with zero `<text>` dependencies and optical corrections for both light and dark grounds.

---

## 2. Files in This Kit (`web/public/brand/`)

| Use case | File |
|---|---|
| Primary horizontal lockup (dark UI / `#1B1A18`) | `pathfinder-horizontal-color-dark.svg` |
| Primary horizontal lockup (light UI / `#EDECE7` or `#FFFFFF`) | `pathfinder-horizontal-color-light.svg` |
| Stacked lockup (dark / light) | `pathfinder-stacked-color-dark.svg` / `pathfinder-stacked-color-light.svg` |
| Standalone symbol (dark / light) | `pathfinder-symbol-color-dark.svg` / `pathfinder-symbol-color-light.svg` |
| One-colour masters | `pathfinder-symbol-black.svg`, `pathfinder-symbol-white.svg`, `pathfinder-symbol-mono-amber.svg` |
| Wordmark only | `pathfinder-wordmark-black.svg`, `pathfinder-wordmark-white.svg` |
| Browser & PWA icons (`web/public/`) | `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png`, `site.webmanifest` |

---

## 3. Colour Palette

| Role | Name | HEX | RGB |
|---|---|---|---|
| Primary dark ground | Warm Charcoal | `#1B1A18` | `27, 26, 24` |
| Primary light ground / dark-mode ink | Warm Paper | `#EDECE7` | `237, 236, 231` |
| Light-mode ink | Deep Ink | `#0C0C0B` | `12, 12, 11` |
| Goal accent | Signal Amber | `#FFBA19` | `255, 186, 25` |

---

## 4. Clear Space & Minimum Sizes
- **Clear space:** Maintain at least **1× the Goal square width** (`48u` on the 256 canvas ≈ `24%` of the symbol width) on all four sides of the symbol or lockup.
- **Minimum size (Symbol):** `16 px` digital (use the dedicated wide-corridor `favicon.svg` at `16–24 px`).
- **Minimum size (Horizontal lockup):** `96 px` wide digital.
- **Dark backgrounds:** Always use the `-dark` masters on `#1B1A18` or black backgrounds — their strokes are optically thinned (`-1.2u`) to counter white-on-dark irradiation.

---

## 5. Do Not
- Do not rotate, skew, stretch, or round the corners of the architectural blocks.
- Do not add drop shadows, outer glow, or gradients to the mark.
- Do not place the `#0C0C0B` light-mode master on dark backgrounds or `#FFBA19` amber on white without sufficient contrast for surrounding text.
- Do not re-typeset the `pathfinder` wordmark in a different font inside official lockups; use the outlined SVG masters.
