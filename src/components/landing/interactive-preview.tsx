"use client";
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";

type PreviewColId = "antrean" | "jalan" | "selesai";

type PreviewCard = {
  id: string;
  col: PreviewColId;
  title: string;
  priority: "Tinggi" | "Sedang" | "Rendah";
  done: boolean;
};

const INITIAL_CARDS: PreviewCard[] = [
  { id: "p1", col: "antrean", title: "Susun struktur tabel board", priority: "Sedang", done: false },
  { id: "p2", col: "antrean", title: "Audit kontras mode gelap", priority: "Tinggi", done: false },
  { id: "p3", col: "jalan", title: "Terapkan batas WIP kolom", priority: "Tinggi", done: false },
  { id: "p4", col: "jalan", title: "Tambah shortcut Ctrl+K", priority: "Sedang", done: false },
  { id: "p5", col: "selesai", title: "Konfigurasi PGlite lokal", priority: "Rendah", done: true },
];

const COLUMNS: { id: PreviewColId; label: string; wipLimit: number | null; next: PreviewColId | null }[] = [
  { id: "antrean", label: "Antrean", wipLimit: null, next: "jalan" },
  { id: "jalan", label: "Dikerjakan", wipLimit: 2, next: "selesai" },
  { id: "selesai", label: "Selesai", wipLimit: null, next: null },
];

export function InteractivePreview() {
  const [cards, setCards] = useState<PreviewCard[]>(INITIAL_CARDS);

  function moveNext(cardId: string, nextCol: PreviewColId) {
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, col: nextCol, done: nextCol === "selesai" } : c))
    );
  }

  function toggleDone(cardId: string) {
    setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, done: !c.done } : c)));
  }

  function resetPreview() {
    setCards(INITIAL_CARDS);
  }

  return (
    <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden shadow-lg">
      <div className="px-4 py-3 border-b border-border-subtle bg-recessed/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] px-2 py-0.5 rounded-md bg-ink text-canvas">
            Pratinjau Interaktif
          </span>
          <span className="text-xs text-ink-muted">Coba geser kartu atau centang tugas</span>
        </div>
        <button
          type="button"
          onClick={resetPreview}
          className="text-xs font-mono text-ink-muted hover:text-ink underline underline-offset-4 py-1"
        >
          Reset contoh
        </button>
      </div>

      <div className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-canvas/60">
        {COLUMNS.map((col) => {
          const colCards = cards.filter((c) => c.col === col.id);
          const overWip = col.wipLimit !== null && colCards.length > col.wipLimit;
          return (
            <div
              key={col.id}
              className={`rounded-xl border p-2.5 flex flex-col gap-2 ${
                overWip
                  ? "border-terracotta bg-terracotta/5"
                  : "border-border-subtle bg-recessed/70"
              }`}
            >
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-xs font-semibold text-ink">{col.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-md ${
                    overWip
                      ? "bg-terracotta text-terracotta-ink font-medium"
                      : "bg-surface text-ink-muted border border-border-subtle"
                  }`}
                >
                  {col.wipLimit ? `${colCards.length}/${col.wipLimit}` : colCards.length}
                </span>
              </div>

              {overWip && (
                <p className="text-[11px] text-terracotta font-medium px-0.5">
                  Melebihi batas WIP ({col.wipLimit})
                </p>
              )}

              <div className="space-y-2">
                {colCards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-lg border border-border-subtle bg-surface p-2.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleDone(card.id)}
                        aria-label={`Tandai ${card.title} ${card.done ? "belum selesai" : "selesai"}`}
                        className={`mt-0.5 h-4 w-4 shrink-0 rounded border flex items-center justify-center transition-colors ${
                          card.done
                            ? "bg-olive border-olive text-olive-ink"
                            : "border-border-strong bg-canvas"
                        }`}
                      >
                        {card.done && <Check className="h-3 w-3" aria-hidden="true" />}
                      </button>
                      <p
                        className={`text-xs leading-4 font-medium flex-1 ${
                          card.done ? "line-through text-ink-muted" : "text-ink"
                        }`}
                      >
                        {card.title}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-recessed text-ink-muted">
                        {card.priority}
                      </span>
                      {col.next && (
                        <button
                          type="button"
                          onClick={() => moveNext(card.id, col.next!)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-terracotta hover:underline"
                        >
                          <span>Pindah</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {colCards.length === 0 && (
                  <p className="text-[11px] text-ink-muted text-center py-4 border border-dashed border-border-subtle rounded-lg">
                    Kolom kosong
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
