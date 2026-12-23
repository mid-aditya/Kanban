import type { CardPriority } from "@/lib/templates";

export const PRIORITY_ORDER: Record<CardPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
  none: 0,
};

export const PRIORITY_META: Record<
  CardPriority,
  { label: string; short: string; badgeClass: string }
> = {
  urgent: {
    label: "Mendesak",
    short: "Mendesak",
    badgeClass: "bg-danger text-white border-danger",
  },
  high: {
    label: "Tinggi",
    short: "Tinggi",
    badgeClass: "bg-terracotta text-terracotta-ink border-terracotta",
  },
  medium: {
    label: "Sedang",
    short: "Sedang",
    badgeClass: "bg-ink text-canvas border-ink",
  },
  low: {
    label: "Rendah",
    short: "Rendah",
    badgeClass: "bg-recessed text-ink border-border-strong/50",
  },
  none: {
    label: "Tanpa prioritas",
    short: "Tanpa",
    badgeClass: "bg-transparent text-ink-muted border-border-subtle",
  },
};

export const PRIORITY_OPTIONS: CardPriority[] = ["none", "low", "medium", "high", "urgent"];
