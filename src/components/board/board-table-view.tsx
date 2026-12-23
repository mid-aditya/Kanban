"use client";
import { useRouter } from "next/navigation";
import { Check, Clock, CheckSquare } from "lucide-react";
import { PRIORITY_META, PRIORITY_OPTIONS } from "@/lib/priority";
import { toggleCardComplete, updateCard, moveCardToList } from "@/lib/actions/cards";
import type { CardPriority } from "@/lib/templates";

type Props = {
  boardId: string;
  lists: any[];
  allLists: any[];
  onCardClick: (card: any) => void;
  onListsChange: (updater: (prev: any[]) => any[]) => void;
};

export function BoardTableView({ boardId, lists, allLists, onCardClick, onListsChange }: Props) {
  const router = useRouter();

  const rows = lists.flatMap((list: any) =>
    list.cards.map((card: any) => ({
      card,
      listId: list.id,
      listTitle: list.title,
    }))
  );

  const activeLists = allLists.filter((l: any) => !l.isArchived);

  if (rows.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <div className="rounded-xl border border-border-subtle bg-surface p-10 text-center space-y-2">
          <h2 className="font-display text-2xl text-ink">Tidak ada kartu untuk ditampilkan</h2>
          <p className="text-sm text-ink-muted">
            Tambahkan kartu baru di tampilan Kanban atau hapus filter yang sedang aktif.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-5">
      <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden shadow-sm">
        <div className="overflow-x-auto studio-scrollbar">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-border-subtle bg-recessed/70 text-[11px] font-mono uppercase tracking-[0.08em] text-ink-muted">
                <th className="py-3 px-3.5 w-10">Selesai</th>
                <th className="py-3 px-3.5">Kartu</th>
                <th className="py-3 px-3.5 w-44">Daftar</th>
                <th className="py-3 px-3.5 w-36">Prioritas</th>
                <th className="py-3 px-3.5 w-40">Label</th>
                <th className="py-3 px-3.5 w-28">Checklist</th>
                <th className="py-3 px-3.5 w-32">Tenggat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-sm">
              {rows.map(({ card, listId }) => {
                const total =
                  card.checklists?.reduce((s: number, ch: any) => s + ch.items.length, 0) ?? 0;
                const done =
                  card.checklists?.reduce(
                    (s: number, ch: any) => s + ch.items.filter((it: any) => it.isCompleted).length,
                    0
                  ) ?? 0;
                const isOverdue =
                  card.dueDate &&
                  !card.isCompleted &&
                  new Date(card.dueDate) < new Date(new Date().setHours(0, 0, 0, 0));
                const prio = (card.priority || "none") as CardPriority;

                return (
                  <tr key={card.id} className="hover:bg-recessed/40 transition-colors">
                    <td className="py-2.5 px-3.5">
                      <button
                        type="button"
                        aria-label={`Tandai ${card.title} ${card.isCompleted ? "belum selesai" : "selesai"}`}
                        onClick={async () => {
                          const next = !card.isCompleted;
                          onListsChange((prev) =>
                            prev.map((l) => ({
                              ...l,
                              cards: l.cards.map((c: any) =>
                                c.id === card.id ? { ...c, isCompleted: next } : c
                              ),
                            }))
                          );
                          await toggleCardComplete(card.id, boardId, next);
                          router.refresh();
                        }}
                        className={`h-6 w-6 rounded border grid place-items-center transition-colors ${
                          card.isCompleted
                            ? "bg-olive border-olive text-olive-ink"
                            : "bg-canvas border-border-strong text-transparent hover:border-ink"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </td>

                    <td className="py-2.5 px-3.5">
                      <button
                        type="button"
                        onClick={() => onCardClick(card)}
                        className={`text-left font-medium hover:text-terracotta transition-colors ${
                          card.isCompleted ? "line-through text-ink-muted" : "text-ink"
                        }`}
                      >
                        {card.title}
                      </button>
                    </td>

                    <td className="py-2.5 px-3.5">
                      <label htmlFor={`tbl-list-${card.id}`} className="sr-only">
                        Pindahkan daftar untuk {card.title}
                      </label>
                      <select
                        id={`tbl-list-${card.id}`}
                        value={listId}
                        onChange={async (e) => {
                          const destListId = e.target.value;
                          if (destListId === listId) return;
                          onListsChange((prev) => {
                            let moved: any = null;
                            const removed = prev.map((l) => {
                              if (l.id !== listId) return l;
                              const idx = l.cards.findIndex((c: any) => c.id === card.id);
                              if (idx !== -1) moved = { ...l.cards[idx], listId: destListId };
                              return { ...l, cards: l.cards.filter((c: any) => c.id !== card.id) };
                            });
                            if (!moved) return prev;
                            return removed.map((l) =>
                              l.id === destListId ? { ...l, cards: [...l.cards, moved] } : l
                            );
                          });
                          await moveCardToList(card.id, listId, destListId, boardId);
                          router.refresh();
                        }}
                        className="h-8 w-full rounded-md border border-border-subtle bg-canvas px-2 text-xs text-ink"
                      >
                        {activeLists.map((l: any) => (
                          <option key={l.id} value={l.id}>
                            {l.title}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-2.5 px-3.5">
                      <label htmlFor={`tbl-prio-${card.id}`} className="sr-only">
                        Ubah prioritas untuk {card.title}
                      </label>
                      <select
                        id={`tbl-prio-${card.id}`}
                        value={prio}
                        onChange={async (e) => {
                          const nextPrio = e.target.value as CardPriority;
                          onListsChange((prev) =>
                            prev.map((l) => ({
                              ...l,
                              cards: l.cards.map((c: any) =>
                                c.id === card.id ? { ...c, priority: nextPrio } : c
                              ),
                            }))
                          );
                          await updateCard(card.id, boardId, { priority: nextPrio });
                          router.refresh();
                        }}
                        className="h-8 w-full rounded-md border border-border-subtle bg-canvas px-2 text-xs font-medium text-ink"
                      >
                        {PRIORITY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {PRIORITY_META[opt].label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-2.5 px-3.5">
                      <div className="flex flex-wrap gap-1">
                        {card.labels?.length > 0 ? (
                          card.labels.map((lb: any) => (
                            <span
                              key={lb.id}
                              className="px-2 py-0.5 rounded text-[11px] font-medium text-white"
                              style={{ backgroundColor: lb.color }}
                            >
                              {lb.name || lb.color}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-ink-muted">Tidak ada</span>
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3.5 font-mono text-xs tabular-nums text-ink-muted">
                      {total > 0 ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          {done}/{total}
                        </span>
                      ) : (
                        "0/0"
                      )}
                    </td>

                    <td className="py-2.5 px-3.5">
                      {card.dueDate ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] ${
                            card.isCompleted
                              ? "bg-olive text-olive-ink"
                              : isOverdue
                              ? "bg-danger-bg text-danger font-medium"
                              : "bg-recessed text-ink"
                          }`}
                        >
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {new Date(card.dueDate).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      ) : (
                        <span className="text-xs text-ink-muted">Belum diatur</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
