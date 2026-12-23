# DESIGN.md: Kanban (Tactile Studio)

## Design Read
Reading this as: Full-stack Kanban workspace application and product landing for small product teams and solo builders, in a Tactile Studio visual language (warm stone canvas, deep charcoal ink, terracotta accent, quiet architectural structure, light and dark modes), dial ENERGY 2 / RHYTHM 2 / MOTION 1.

## Identity and Character
- **Product voice**: Calm, grounded, tactile studio notebook. No startup hype, no fake statistics, no em dashes, no decorative emoji.
- **Identity motif**: Architectural index cards on a warm stone desk, paired with crisp 1px structural borders, tabular monospace counters (`01`, `3/5`, `WIP 4/3`), and a single terracotta accent used only for primary actions, active focus, and urgent signals.
- **Radius system (R-11)**: No uniform pill-everything.
  - Primary buttons and tabs: `8px` (`rounded-lg`)
  - Cards and list columns: `10px` to `12px` (`rounded-xl`)
  - Small metadata tags and status chips: `4px` to `6px` (`rounded-md`)
  - Avatars only: `9999px` (`rounded-full`)

## Color System (R-01, R-25, R-29, R-34)
Core palette: Stone neutral + Deep Charcoal ink + Olive positive + Terracotta accent (1 accent).

### Light Mode (Default)
- Canvas (`--bg-canvas`): `#F5F2EC`
- Elevated surface (`--bg-surface`): `#FDFBF7`
- Recessed surface / column (`--bg-recessed`): `#EAE5DC`
- Subtle border (`--border-subtle`): `#D5CEC2`
- Interactive border (`--border-strong`): `#8A8275`
- Primary ink (`--ink-primary`): `#181715` (16.03:1 on canvas)
- Secondary ink (`--ink-secondary`): `#57534E` (6.83:1 on canvas, 7.38:1 on surface, 6.08:1 on column)
- Accent Terracotta (`--accent`): `#B84A2C` (5.18:1 with `#FFFFFF`, 5.01:1 on surface)
- Accent Hover (`--accent-hover`): `#9C3B20` (6.86:1 with `#FFFFFF`)
- Positive Olive (`--positive`): `#2C3E35` (11.37:1 with `#FFFFFF`)

### Dark Mode (Toggleable via topbar and landing nav)
- Canvas (`--bg-canvas`): `#141312`
- Elevated surface (`--bg-surface`): `#1E1C1A`
- Recessed surface / column (`--bg-recessed`): `#262320`
- Subtle border (`--border-subtle`): `#3B3630`
- Interactive border (`--border-strong`): `#6B6359`
- Primary ink (`--ink-primary`): `#F3EFE9` (16.20:1 on canvas)
- Secondary ink (`--ink-secondary`): `#B4ACA0` (8.26:1 on canvas, 7.56:1 on surface, 6.96:1 on column)
- Accent Warm Terracotta (`--accent`): `#E06D4C` (5.71:1 with `#141312`, 5.23:1 on dark surface)
- Accent Hover (`--accent-hover`): `#EA8264`
- Positive Sage (`--positive`): `#4D7C64`

## Typography (R-06)
- **Display**: `Instrument Serif` for editorial page titles and landing headlines only, giving the studio tool warmth and distinction from generic sans-only SaaS dashboards.
- **UI Body**: `Plus Jakarta Sans` (or `Instrument Sans`) for crisp legibility at dense board sizes (12px to 15px).
- **Counters & Metadata**: `IBM Plex Mono` with `tabular-nums` strictly for counts, dates, WIP ratios, and keyboard shortcuts (`Ctrl+K`). Never used for large decorative headings.

## Dials & Motion (Part 3, R-19, R-39)
- **ENERGY 2**: Clear focal point per screen (interactive board canvas on `/b/[boardId]`, workspace boards grid on `/boards`, real preview + direct entry on `/`), terracotta reserved for the primary action and active states.
- **RHYTHM 2**: Structured consistency inside the workspace app; varied composition across landing sections (split hero, editorial workflow strip, asymmetric feature breakdown, honest local-first architecture note).
- **MOTION 1**: Crisp hover/focus transitions (150ms) and drag-and-drop physical lift only. Zero endless loops, zero pulsing dots, zero scroll-jacking. Full `prefers-reduced-motion: reduce` support.

## Elevation & Surface Discipline (R-10, R-12, R-13)
- Flat by default with 1px structural borders.
- Shadows reserved strictly for floating overlays (modals, command palette, dropdown popovers) and actively dragged cards.
- Backdrop blur capped at 1 surface maximum (modal backdrop or translucent board header over photo).
- Zero decorative glows.
