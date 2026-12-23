"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BOARD_TEMPLATES, type BoardTemplate } from "@/lib/templates";
import { createBoardFromTemplate } from "@/lib/actions/boards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";

const CATEGORIES: ("Semua" | BoardTemplate["category"])[] = [
  "Semua",
  "Produk",
  "Editorial",
  "Klien",
  "Operasional",
  "Pribadi",
];

export function TemplatesClient({ workspaces }: { workspaces: { id: string; name: string }[] }) {
  const router = useRouter();
  const [category, setCategory] = useState<"Semua" | BoardTemplate["category"]>("Semua");
  const [selected, setSelected] = useState<BoardTemplate | null>(null);
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible =
    category === "Semua"
      ? BOARD_TEMPLATES
      : BOARD_TEMPLATES.filter((t) => t.category === category);

  function openModal(tpl: BoardTemplate) {
    setSelected(tpl);
    setTitle(tpl.name);
    setWorkspaceId(workspaces[0]?.id ?? "");
    setError(null);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !workspaceId) return;
    setSubmitting(true);
    setError(null);
    try {
      const board = await createBoardFromTemplate(workspaceId, selected.id, title.trim() || selected.name);
      setSelected(null);
      router.push(`/b/${board.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err?.message ?? "Gagal membuat papan dari template.");
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-[1120px] mx-auto p-4 sm:p-6 md:p-8 space-y-6">
      <div className="space-y-1.5">
        <h1 className="font-display text-3xl leading-none text-ink">Template Papan</h1>
        <p className="text-sm text-ink-muted">
          Mulai lebih cepat dengan struktur daftar, batas WIP, label, dan kartu awal yang siap dipakai.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter kategori template">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(cat)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium border transition-colors ${
                active
                  ? "bg-ink text-canvas border-ink"
                  : "bg-surface text-ink-muted border-border-subtle hover:bg-recessed hover:text-ink"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {workspaces.length === 0 && (
        <div className="rounded-xl border border-border-subtle bg-surface p-5 text-sm text-ink-muted">
          Kamu belum memiliki workspace. Buat workspace terlebih dahulu di halaman Papan untuk memakai template.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((tpl) => {
          const cardCount = tpl.lists.reduce((sum, l) => sum + l.cards.length, 0);
          return (
            <article
              key={tpl.id}
              className="rounded-xl border border-border-subtle bg-surface overflow-hidden flex flex-col"
            >
              <div
                className="h-24 p-4 flex flex-col justify-between text-white"
                style={{ backgroundColor: tpl.backgroundColor }}
              >
                <span className="self-start font-mono text-[10px] uppercase tracking-[0.12em] bg-black/30 px-2 py-0.5 rounded">
                  {tpl.category}
                </span>
                <h2 className="text-base font-semibold leading-snug">{tpl.name}</h2>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <p className="text-sm text-ink-muted leading-6">{tpl.summary}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {tpl.lists.map((l) => (
                      <span
                        key={l.title}
                        className="font-mono text-[11px] px-2 py-0.5 rounded bg-recessed text-ink"
                      >
                        {l.title}
                        {l.wipLimit ? ` (WIP ${l.wipLimit})` : ""}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    {tpl.lists.length} daftar · {cardCount} kartu
                  </span>
                  <Button
                    size="sm"
                    disabled={workspaces.length === 0}
                    onClick={() => openModal(tpl)}
                  >
                    Gunakan template
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <Dialog
        open={Boolean(selected)}
        onOpenChangeAction={(open) => {
          if (!open) setSelected(null);
        }}
        ariaLabel="Buat papan dari template"
      >
        <DialogContent className="max-w-md mx-auto" onCloseAction={() => setSelected(null)}>
          <DialogHeader>
            <h2 className="font-display text-2xl text-ink">Buat papan dari template</h2>
            <p className="text-xs text-ink-muted mt-1">{selected?.name}</p>
          </DialogHeader>
          <form onSubmit={handleCreate} className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="tpl-board-title" className="block text-xs font-medium text-ink">
                Judul papan
              </label>
              <Input
                id="tpl-board-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Nama papan baru"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tpl-workspace" className="block text-xs font-medium text-ink">
                Workspace tujuan
              </label>
              <select
                id="tpl-workspace"
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                className="w-full h-10 rounded-lg border border-border-strong/50 bg-surface px-3 text-sm text-ink"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <div role="alert" className="rounded-lg bg-danger-bg text-danger px-3 py-2 text-xs font-medium">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setSelected(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={submitting || !title.trim() || !workspaceId}>
                {submitting ? "Membuat papan..." : "Buat papan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
