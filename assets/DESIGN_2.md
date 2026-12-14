---
name: Media Pulse Stark Editorial
colors:
  surface: '#f9f9ff'
  surface-dim: '#d3daea'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f0f3ff'
  surface-container: '#e7eefe'
  surface-container-high: '#e2e8f8'
  surface-container-highest: '#dce2f3'
  on-surface: '#151c27'
  on-surface-variant: '#434655'
  inverse-surface: '#2a313d'
  inverse-on-surface: '#ebf1ff'
  outline: '#747686'
  outline-variant: '#c4c5d7'
  surface-tint: '#2151da'
  primary: '#0037b0'
  on-primary: '#ffffff'
  primary-container: '#1d4ed8'
  on-primary-container: '#cad3ff'
  inverse-primary: '#b7c4ff'
  secondary: '#575e70'
  on-secondary: '#ffffff'
  secondary-container: '#d9dff5'
  on-secondary-container: '#5c6274'
  tertiary: '#7f2500'
  on-tertiary: '#ffffff'
  tertiary-container: '#a73400'
  on-tertiary-container: '#ffc9b7'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dce1ff'
  primary-fixed-dim: '#b7c4ff'
  on-primary-fixed: '#001551'
  on-primary-fixed-variant: '#0039b5'
  secondary-fixed: '#dce2f7'
  secondary-fixed-dim: '#c0c6db'
  on-secondary-fixed: '#141b2b'
  on-secondary-fixed-variant: '#404758'
  tertiary-fixed: '#ffdbcf'
  tertiary-fixed-dim: '#ffb59c'
  on-tertiary-fixed: '#390c00'
  on-tertiary-fixed-variant: '#832700'
  background: '#f9f9ff'
  on-background: '#151c27'
  surface-variant: '#dce2f3'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 1.25rem
    fontWeight: '600'
    lineHeight: 1.5rem
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: '600'
    lineHeight: 1.375rem
    letterSpacing: -0.015em
  body-md:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: '400'
    lineHeight: 1.25rem
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 0.8125rem
    fontWeight: '400'
    lineHeight: 1.125rem
    letterSpacing: 0em
  data-mono:
    fontFamily: Inter
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1rem
    letterSpacing: -0.01em
  label-xs:
    fontFamily: Inter
    fontSize: 0.6875rem
    fontWeight: '600'
    lineHeight: 0.875rem
    letterSpacing: 0.04em
  column-header:
    fontFamily: Inter
    fontSize: 0.6875rem
    fontWeight: '500'
    lineHeight: 0.875rem
    letterSpacing: 0.03em
spacing:
  gutter: 0.75rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.375rem
  space-md: 0.5rem
  space-lg: 0.75rem
  space-xl: 1rem
---

## Brand & Style

This design system delivers an austere, razor-sharp editorial data environment built for high-throughput media monitoring, press analysis, and live editorial feeds. The visual signature borrows heavily from financial terminals, mid-century Swiss broadsheets, and raw typographic ledgers: unembellished, analytical, and intensely functional.

### Aesthetic Principles
- **Editorial Utility:** Every pixel serves information density. Graphic decoration, rounded container surfaces, elevation shadows, and colorful accents are eliminated in favor of pristine hierarchy and line work.
- **Micro-Typography & Tabular Focus:** Data is surfaced through disciplined micro-scale type, structured baseline grids, and monospaced or tabular numeral configurations.
- **Structural Lines:** Separation is established strictly via single-pixel borders (`#e5e7eb`), hairline delimiters, and background hover transitions.

## Colors

The palette is stark, clinical, and high-contrast monochrome, punctuated exclusively by an electric cobalt accent reserved for active navigation, hyperlinked editorial sources, and selected data rows.

### Palette Architecture
- **Canvas & Surface Base:** Pure White (`#ffffff`) throughout all primary backdrops and table surfaces. Off-white canvas backgrounds are explicitly disallowed to maintain maximum contrast.
- **Editorial Ink (Primary Copy):** Jet Slate (`#111827`) for standard headlines, data metrics, and high-priority readouts.
- **Secondary Ink (Metadata & Timestamps):** Muted Slate (`#4b5563` and `#6b7280`) for column headers, tags, status labels, and source lines.
- **Cobalt Accent:** `#1d4ed8` utilized strictly for interactive focus, selected row indicators, active tab states, and unread signal tags.
- **Structural Dividing Lines:** Crisp Cool Gray (`#e5e7eb`) for row dividers, column borders, and ledger margins.
- **Hover & Interaction Wash:** Ghost Gray (`#f9fafb`) for cursor row hover states, and Ultra-Light Cobalt (`#eff6ff`) for selected row fills.

## Typography

Typography is locked to **Inter** across all roles, optimized strictly for information-dense data ingestion. 

### Typographic Directives
- **Tabular Figures:** All numeric output, dates, counts, and timestamps must enable OpenType tabular digits (`font-variant-numeric: tabular-nums; font-feature-settings: 'tnum' 1;`).
- **Compact Scale:** Standard copy tops out at `14px` (`0.875rem`), with the bulk of tabular reporting rendered between `11px` (`0.6875rem`) and `13px` (`0.8125rem`).
- **Column Headers:** Always uppercase or capitalized smallcaps, weighted at 500, with letter spacing widened to `+0.03em` for crisp readability at small dimensions.

## Layout & Spacing

The layout is an edge-to-edge, fluid-width framework designed to maximize horizontal screen real estate for wide data tables and stream feeds.

### Structure & Density
- **Fluid Ledger:** Canvas spans full screen viewport with fixed outer borders. Margin paddings are locked to `1rem` on desktop and `0.75rem` on mobile.
- **Dense Row Heights:** Standard table rows have an absolute vertical cadence of `32px` to `36px` (`padding: 0.375rem 0.5rem`). Compact inspection modes compress to `28px`.
- **Horizontal Anchors:** Table cells align left for textual metadata and source headlines; right-aligned for all metrics, sentiment numbers, and volume statistics.
- **Grid Lines:** Grid borders do not wrap individual cells with pill backgrounds; vertical column divider lines are either hairline `#e5e7eb` or omitted in favor of strict column gutters (`0.75rem`).

## Elevation & Depth

This system intentionally deploys zero drop shadows, blur filters, or stacked surface heights.

### Depth Rules
- **Flat Stratum:** Depth is produced exclusively via continuous 1px solid hairline borders (`#e5e7eb`).
- **Overlays & Drawers:** Filter panels, flyout menus, and side inspectors slide in flat on top of the grid with a 1px solid border separating them from the canvas. 
- **Z-Index Layering:** Modals and context menus feature an opaque white base (`#ffffff`) and a strict 1px perimeter line (`#111827` or `#d1d5db`), devoid of box shadows or diffusion blurs.

## Shapes

The geometric framework is completely stark and sharp: `roundedness: 0`.

### Geometry Standards
- **Zero Radius:** All corners, including table cells, action buttons, toolbars, input frames, badges, and dropdown menus, adhere strictly to a `0px` border radius.
- **Precision Halos:** Focus indicators are sharp 1px or 2px inset/offset lines in Cobalt (`#1d4ed8`), preserving absolute angular clarity.

## Components

### Data Tables
- **Header Bar:** Flat background (`#ffffff`), bottom border 1px solid `#111827` (or `#e5e7eb` double line). Header labels in `column-header` style, colored `#6b7280`.
- **Rows:** Bottom border 1px solid `#e5e7eb`. Background is pure white (`#ffffff`).
- **Hover State:** Cursor movement turns the entire row to `#f9fafb`. No elevation changes or scale transformations.
- **Selected State:** Selected row shifts to `#eff6ff` with a left 2px vertical border accent in Cobalt (`#1d4ed8`).

### Buttons & Quick Actions
- **Primary Action:** Solid `#111827` background, white Inter font, 0px radius, padding `0.25rem 0.625rem`, `0.75rem` font size. Hover shifts to `#1d4ed8`.
- **Ghost/Table Action:** Transparent background with 1px border `#e5e7eb`, text color `#111827`. Hover updates border to `#111827`.

### Input Fields & Filter Triggers
- **Filters & Search:** 1px border `#e5e7eb`, 0px radius, font size `0.75rem`. Focus switches border color directly to `#1d4ed8` without glow or shadow. Placeholder text in `#9ca3af`.

### Tags & Editorial Chips
- **Source / Status Tags:** Unfilled, sharp rectangles with 1px border `#e5e7eb`, text `#4b5563`, padding `0.125rem 0.375rem`, size `0.6875rem`.
- **Cobalt Tag (Active/Live):** 1px border `#1d4ed8`, text `#1d4ed8`, background transparent.

### Checkboxes & Selectors
- **Table Selector:** Sharp 12px × 12px square, 1px border `#9ca3af`. Checked state fills `#1d4ed8` with a crisp white tick mark.