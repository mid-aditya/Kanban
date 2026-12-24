# DESIGN.md: Kanban Studio Desktop (Pure Rust + Iced)

## Design Read
Reading this as: Internal company operations and Kanban desktop application in Pure Rust (Iced) for a 16-person team (Bos, Manajemen, HRD, PM/Support, Programmer), in a Tactile Studio visual language (warm stone canvas, deep charcoal ink, terracotta accent, olive positive, light and dark modes), dial ENERGY 2 / RHYTHM 2 / MOTION 1.

## Identity and Character
- **Product voice**: Calm, direct, grounded internal studio workbench. Zero startup buzzwords, zero em dashes, zero decorative emoji, zero fabricated numbers.
- **Identity motif**: Tactile index cards and hairline architectural borders on warm stone, paired with crisp tabular numbers for WIP limits, leave quota (12 days/year), attendance summaries, and live KPI metrics.
- **Role-aware ergonomics**: The sidebar and approval panels reflect each logged-in employee's real role (Restu as Bos; Rizal, Chandra, Yoan as Manajemen; Dini as HRD; Faizal, Qiqi, Wanda as PM/Support; Galih, Fatur, Raihan, Sandy, Arya, Elang, Aji, Dadan as Programmer).

## Color System (R-01, R-25, R-29, R-34)
Core palette: Warm Stone neutral + Deep Charcoal ink + Olive positive + Terracotta accent (1 accent).

### Light Mode (Default)
- Canvas: `#F5F2EC`
- Elevated surface: `#FDFBF7`
- Recessed surface / column: `#EAE5DC`
- Subtle border: `#D5CEC2`
- Strong border: `#8A8275`
- Primary ink: `#181715` (16.03:1 on canvas)
- Secondary ink: `#57534E` (6.83:1 on canvas, 7.38:1 on surface, 6.08:1 on column)
- Terracotta accent: `#B84A2C` (5.18:1 with `#FFFFFF`)
- Terracotta hover: `#9C3B20` (6.86:1 with `#FFFFFF`)
- Olive positive: `#2C3E35` (11.37:1 with `#FFFFFF`)
- Danger text: `#B42318` on `#FDECEB`

### Dark Mode (Toggleable in Topbar)
- Canvas: `#141312`
- Elevated surface: `#1E1C1A`
- Recessed surface / column: `#262320`
- Subtle border: `#3B3630`
- Strong border: `#6B6359`
- Primary ink: `#F3EFE9` (16.20:1 on canvas)
- Secondary ink: `#B4ACA0` (8.26:1 on canvas, 7.56:1 on surface, 6.96:1 on column)
- Terracotta accent: `#E06D4C` (5.71:1 with `#141312`)
- Terracotta hover: `#EA8264`
- Olive positive: `#4D7C64`
- Danger text: `#F87171` on `#3A1D1D`

## Dials & Elevation (R-10, R-11, R-12, R-13, R-19)
- **ENERGY 2 / RHYTHM 2 / MOTION 1**: Flat architectural surfaces with 1px structural borders, restrained radii (`6px` badges, `8px` controls, `10px` cards/columns), terracotta reserved for primary action, active navigation indicator, and WIP/urgent warnings.
