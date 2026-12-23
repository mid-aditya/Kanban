"use client";
import { useState, useEffect, useRef } from "react";
import { Draggable, Droppable } from "@hello-pangea/dnd";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  X,
  Copy,
  Archive,
  Trash2,
  Paperclip,
  MessageCircle,
  CheckSquare,
  Clock,
  AlignLeft,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createCard, toggleCardComplete } from "@/lib/actions/cards";
import {
  updateListTitle,
  updateListWipLimit,
  archiveList,
  deleteList,
  copyList,
} from "@/lib/actions/lists";
import { PRIORITY_META, PRIORITY_OPTIONS } from "@/lib/priority";
import type { CardPriority } from "@/lib/templates";

function MemberMiniAvatar({ member }: { member: { id: string; name?: string | null; email?: string | null; image?: string | null } }) {
  if (member.image) {
    return (
      <img
        src={member.image}
        alt={member.name ?? member.email ?? "Anggota"}
        title={member.name ?? member.email ?? "Anggota"}
        width={24}
        height={24}
        className="h-6 w-6 rounded-full border-2 border-surface object-cover bg-surface"
      />
    );
  }
  const ch = (member.name || member.email || "U")[0]?.toUpperCase() || "U";
  return (
    <span
      title={member.name ?? member.email ?? "Anggota"}
      className="h-6 w-6 rounded-full border-2 border-surface bg-ink text-canvas font-mono text-[10px] font-medium grid place-items-center"
    >
      {ch}
    </span>
  );
}

function CardBadges({
  card,
  onToggleComplete,
}: {
  card: any;
  onToggleComplete?: () => void;
}) {
  const total = card.checklists?.reduce((s: number, ch: any) => s + ch.items.length, 0) ?? 0;
  const done =
    card.checklists?.reduce(
      (s: number, ch: any) => s + ch.items.filter((it: any) => it.isCompleted).length,
      0
    ) ?? 0;
  const isOverdue =
    card.dueDate &&
    !card.isCompleted &&
    new Date(card.dueDate) < new Date(new Date().setHours(0, 0, 0, 0));
  const isDueSoon =
    card.dueDate &&
    !card.isCompleted &&
    !isOverdue &&
    new Date(card.dueDate).getTime() - Date.now() < 2 * 24 * 60 * 60 * 1000;
  const prio = (card.priority || "none") as CardPriority;

  const hasAny =
    prio !== "none" ||
    card.dueDate ||
    total > 0 ||
    card.comments?.length > 0 ||
    card.attachments?.length > 0 ||
    card.description ||
    card.isArchived;

  if (!hasAny) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
      {prio !== "none" && (
        <span
          className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium border ${PRIORITY_META[prio].badgeClass}`}
        >
          {PRIORITY_META[prio].short}
        </span>
      )}
      {card.dueDate && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleComplete?.();
          }}
          aria-label={card.isCompleted ? "Tandai belum selesai" : "Tandai selesai"}
          title={card.isCompleted ? "Tandai belum selesai" : "Tandai selesai"}
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[11px] font-medium border transition-colors ${
            card.isCompleted
              ? "bg-olive text-olive-ink border-olive"
              : isOverdue
              ? "bg-danger-bg text-danger border-danger/30"
              : isDueSoon
              ? "bg-terracotta/15 text-terracotta border-terracotta/40"
              : "bg-recessed text-ink-muted border-transparent hover:border-border-strong/50"
          }`}
        >
          <Clock className="h-3 w-3" aria-hidden="true" />
          <span>{new Date(card.dueDate).toLocaleDateString("id-ID", { month: "short", day: "numeric" })}</span>
          {card.isCompleted && <span aria-hidden="true">✓</span>}
        </button>
      )}
      {total > 0 && (
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[11px] tabular-nums ${
            done === total && total > 0
              ? "bg-olive text-olive-ink"
              : "bg-recessed text-ink-muted"
          }`}
        >
          <CheckSquare className="h-3 w-3" aria-hidden="true" />
          <span>
            {done}/{total}
          </span>
        </span>
      )}
      {card.comments?.length > 0 && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-recessed text-ink-muted font-mono text-[11px] tabular-nums">
          <MessageCircle className="h-3 w-3" aria-hidden="true" />
          <span>{card.comments.length}</span>
        </span>
      )}
      {card.attachments?.length > 0 && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-recessed text-ink-muted font-mono text-[11px] tabular-nums">
          <Paperclip className="h-3 w-3" aria-hidden="true" />
          <span>{card.attachments.length}</span>
        </span>
      )}
      {card.description && (
        <span
          title="Memiliki deskripsi"
          className="inline-flex items-center px-1.5 py-0.5 rounded bg-recessed text-ink-muted"
        >
          <AlignLeft className="h-3 w-3" aria-hidden="true" />
          <span className="sr-only">Memiliki deskripsi</span>
        </span>
      )}
      {card.isArchived && (
        <span className="px-1.5 py-0.5 rounded bg-danger-bg text-danger text-[11px] font-medium">
          Arsip
        </span>
      )}
    </div>
  );
}

export function ListColumn({ list, index, boardId, onCardClick, onListsChange }: any) {
  const router = useRouter();
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(list.title);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [wipInput, setWipInput] = useState(list.wipLimit ? String(list.wipLimit) : "");
  const [addingCard, setAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState("");
  const [newCardPriority, setNewCardPriority] = useState<CardPriority>("none");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTitle(list.title);
  }, [list.title]);

  useEffect(() => {
    setWipInput(list.wipLimit ? String(list.wipLimit) : "");
  }, [list.wipLimit]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setConfirmDelete(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setConfirmDelete(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, [menuOpen]);

  const activeCardCount = list.cards.filter((c: any) => !c.isArchived).length;
  const overWip = typeof list.wipLimit === "number" && activeCardCount > list.wipLimit;

  async function handleTitleSubmit() {
    const clean = title.trim();
    if (!clean || clean === list.title) {
      setTitle(list.title);
      setEditingTitle(false);
      return;
    }
    setEditingTitle(false);
    onListsChange((prev: any) => prev.map((l: any) => (l.id === list.id ? { ...l, title: clean } : l)));
    await updateListTitle(list.id, boardId, clean);
    router.refresh();
  }

  async function handleSaveWip(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = wipInput.trim();
    const parsed = trimmed === "" ? null : Number(trimmed);
    if (parsed !== null && (!Number.isInteger(parsed) || parsed < 1 || parsed > 100)) return;
    onListsChange((prev: any) => prev.map((l: any) => (l.id === list.id ? { ...l, wipLimit: parsed } : l)));
    setMenuOpen(false);
    await updateListWipLimit(list.id, boardId, parsed);
    router.refresh();
  }

  async function handleAddCard(e: React.FormEvent) {
    e.preventDefault();
    if (!newCardTitle.trim()) return;
    const clean = newCardTitle.trim();
    const temp = {
      id: `temp-${Date.now()}`,
      listId: list.id,
      title: clean,
      description: null,
      position: 999999,
      dueDate: null,
      isCompleted: false,
      priority: newCardPriority,
      coverColor: null,
      isArchived: false,
      labels: [],
      checklists: [],
      comments: [],
      members: [],
      attachments: [],
    };
    onListsChange((prev: any) =>
      prev.map((l: any) => (l.id === list.id ? { ...l, cards: [...l.cards, temp] } : l))
    );
    setNewCardTitle("");
    setNewCardPriority("none");
    await createCard(list.id, boardId, clean, newCardPriority);
    router.refresh();
  }

  if (list.isArchived) {
    return (
      <Draggable draggableId={list.id} index={index}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.draggableProps}
            className={`shrink-0 w-[280px] bg-recessed/80 text-ink rounded-xl border border-dashed border-border-strong flex flex-col p-3 gap-2.5 ${
              snapshot.isDragging ? "shadow-xl" : ""
            }`}
          >
            <div {...provided.dragHandleProps} className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-ink-muted line-through truncate">
                {list.title}
              </span>
              <span className="text-[11px] bg-danger-bg text-danger px-2 py-0.5 rounded font-mono font-medium">
                Arsip
              </span>
            </div>
            <p className="text-xs text-ink-muted">{list.cards.length} kartu diarsipkan</p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={async () => {
                  await archiveList(list.id, boardId, false);
                  router.refresh();
                }}
              >
                Buka arsip
              </Button>
              <Button
                size="sm"
                variant="destructive"
                aria-label="Hapus daftar permanen"
                onClick={async () => {
                  await deleteList(list.id, boardId);
                  router.refresh();
                }}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </Draggable>
    );
  }

  return (
    <Draggable draggableId={list.id} index={index}>
      {(provided, snapshot) => (
        <section
          ref={provided.innerRef}
          {...provided.draggableProps}
          aria-label={`Daftar ${list.title}`}
          className={`shrink-0 w-[284px] rounded-xl border flex flex-col max-h-[calc(100vh-190px)] transition-colors ${
            overWip
              ? "bg-surface border-terracotta"
              : "bg-recessed border-border-subtle"
          } ${snapshot.isDragging ? "shadow-2xl ring-2 ring-terracotta" : ""}`}
        >
          <div
            {...provided.dragHandleProps}
            className="flex items-center justify-between gap-2 px-3 py-2.5 shrink-0"
          >
            {editingTitle ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleTitleSubmit();
                }}
                className="flex-1"
              >
                <label htmlFor={`edit-list-${list.id}`} className="sr-only">
                  Ubah judul daftar
                </label>
                <Input
                  id={`edit-list-${list.id}`}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                  onBlur={handleTitleSubmit}
                  className="h-8 text-sm font-semibold"
                />
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                className="font-semibold text-sm text-ink text-left flex-1 truncate px-1.5 py-1 rounded-md hover:bg-surface/80"
              >
                {list.title}
              </button>
            )}

            <span
              title={list.wipLimit ? `Batas WIP: ${list.wipLimit} kartu` : `${activeCardCount} kartu`}
              className={`font-mono text-[11px] tabular-nums px-2 py-0.5 rounded-md border ${
                overWip
                  ? "bg-terracotta text-terracotta-ink border-terracotta font-semibold"
                  : "bg-surface text-ink-muted border-border-subtle"
              }`}
            >
              {list.wipLimit ? `${activeCardCount}/${list.wipLimit}` : activeCardCount}
            </span>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-label={`Menu daftar ${list.title}`}
                aria-expanded={menuOpen}
                onClick={() => {
                  setMenuOpen((v) => !v);
                  setConfirmDelete(false);
                }}
                className="h-8 w-8 grid place-items-center rounded-md hover:bg-surface text-ink-muted hover:text-ink"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-9 w-64 bg-surface text-ink rounded-xl shadow-xl border border-border-subtle z-30 p-3 space-y-2">
                  <div className="flex items-center justify-between pb-1.5 border-b border-border-subtle">
                    <span className="text-xs font-semibold">Aksi daftar</span>
                    <button
                      type="button"
                      aria-label="Tutup menu daftar"
                      onClick={() => setMenuOpen(false)}
                      className="h-7 w-7 grid place-items-center rounded-md hover:bg-recessed"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveWip} className="space-y-1.5 pb-2 border-b border-border-subtle">
                    <label htmlFor={`wip-${list.id}`} className="block text-xs font-medium text-ink-muted">
                      Batas WIP (kosongkan untuk tanpa batas)
                    </label>
                    <div className="flex gap-1.5">
                      <Input
                        id={`wip-${list.id}`}
                        type="number"
                        min={1}
                        max={100}
                        placeholder="Misal: 3"
                        value={wipInput}
                        onChange={(e) => setWipInput(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Button type="submit" size="sm" className="h-8 px-3">
                        Simpan
                      </Button>
                    </div>
                  </form>

                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        await copyList(list.id, boardId);
                        router.refresh();
                      }}
                      className="w-full text-left px-2.5 py-2 text-xs font-medium hover:bg-recessed rounded-lg flex gap-2 items-center"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Salin daftar</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        await archiveList(list.id, boardId, true);
                        router.refresh();
                      }}
                      className="w-full text-left px-2.5 py-2 text-xs font-medium hover:bg-recessed rounded-lg flex gap-2 items-center"
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Arsipkan daftar</span>
                    </button>
                  </div>

                  <div className="border-t border-border-subtle pt-2">
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="w-full text-left px-2.5 py-2 text-xs font-medium hover:bg-danger-bg text-danger rounded-lg flex gap-2 items-center"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hapus daftar permanen</span>
                      </button>
                    ) : (
                      <div className="space-y-2 p-2 rounded-lg bg-danger-bg">
                        <p className="text-xs text-danger font-medium">
                          Hapus daftar ini beserta seluruh kartunya?
                        </p>
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            variant="destructive"
                            className="flex-1 h-8"
                            onClick={async () => {
                              setMenuOpen(false);
                              await deleteList(list.id, boardId);
                              router.refresh();
                            }}
                          >
                            Hapus
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8"
                            onClick={() => setConfirmDelete(false)}
                          >
                            Batal
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {overWip && (
            <div className="mx-3 mb-2 px-2.5 py-1.5 rounded-lg bg-terracotta/12 border border-terracotta/40 text-xs text-terracotta font-medium flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Melebihi batas WIP ({activeCardCount}/{list.wipLimit})</span>
            </div>
          )}

          <Droppable droppableId={list.id} type="CARD">
            {(dropProvided, dropSnapshot) => (
              <div
                ref={dropProvided.innerRef}
                {...dropProvided.droppableProps}
                className={`flex-1 overflow-y-auto studio-scrollbar px-2.5 pb-1 space-y-2 min-h-[16px] rounded-lg transition-colors ${
                  dropSnapshot.isDraggingOver ? "bg-terracotta/10" : ""
                }`}
              >
                {list.cards.map((card: any, idx: number) => (
                  <Draggable key={card.id} draggableId={card.id} index={idx}>
                    {(cardProvided, cardSnapshot) => (
                      <div
                        ref={cardProvided.innerRef}
                        {...cardProvided.draggableProps}
                        {...cardProvided.dragHandleProps}
                        role="button"
                        tabIndex={0}
                        aria-label={`Buka kartu ${card.title}`}
                        onClick={() => !String(card.id).startsWith("temp-") && onCardClick(card)}
                        onKeyDown={(e) => {
                          if ((e.key === "Enter" || e.key === " ") && !String(card.id).startsWith("temp-")) {
                            e.preventDefault();
                            onCardClick(card);
                          }
                        }}
                        className={`bg-surface text-ink rounded-lg border border-border-subtle p-3 hover:border-terracotta transition-colors group ${
                          cardSnapshot.isDragging ? "shadow-2xl ring-2 ring-terracotta" : ""
                        } ${card.isArchived ? "opacity-65" : ""}`}
                      >
                        {card.coverColor && (
                          <div
                            className="h-7 rounded-t-md -mx-3 -mt-3 mb-2.5"
                            style={{ backgroundColor: card.coverColor }}
                          />
                        )}
                        {card.labels?.length > 0 && (
                          <div className="flex gap-1.5 flex-wrap mb-2">
                            {card.labels.map((lb: any) => (
                              <span
                                key={lb.id}
                                className="px-2 py-0.5 rounded text-[10px] font-medium text-white"
                                style={{ backgroundColor: lb.color }}
                              >
                                {lb.name || "Label"}
                              </span>
                            ))}
                          </div>
                        )}
                        <p
                          className={`text-sm leading-5 font-medium whitespace-pre-wrap break-words ${
                            card.isCompleted ? "line-through text-ink-muted" : "text-ink"
                          }`}
                        >
                          {card.title}
                        </p>
                        <CardBadges
                          card={card}
                          onToggleComplete={async () => {
                            const next = !card.isCompleted;
                            onListsChange((prev: any) =>
                              prev.map((l: any) => ({
                                ...l,
                                cards: l.cards.map((c: any) =>
                                  c.id === card.id ? { ...c, isCompleted: next } : c
                                ),
                              }))
                            );
                            await toggleCardComplete(card.id, boardId, next);
                            router.refresh();
                          }}
                        />
                        {card.members?.length > 0 && (
                          <div className="flex -space-x-1.5 mt-2.5 justify-end">
                            {card.members.slice(0, 4).map((m: any) => (
                              <MemberMiniAvatar key={m.id} member={m} />
                            ))}
                            {card.members.length > 4 && (
                              <span className="h-6 w-6 rounded-full bg-recessed border-2 border-surface grid place-items-center font-mono text-[10px] font-medium text-ink">
                                +{card.members.length - 4}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </Draggable>
                ))}
                {dropProvided.placeholder}
                {list.cards.length === 0 && (
                  <p className="text-xs text-ink-muted text-center py-5 border border-dashed border-border-subtle rounded-lg">
                    Belum ada kartu di daftar ini
                  </p>
                )}
              </div>
            )}
          </Droppable>

          <div className="p-2.5 shrink-0">
            {addingCard ? (
              <form onSubmit={handleAddCard} className="space-y-2 bg-surface p-2.5 rounded-lg border border-border-subtle">
                <label htmlFor={`add-card-${list.id}`} className="sr-only">
                  Judul kartu baru
                </label>
                <Textarea
                  id={`add-card-${list.id}`}
                  placeholder="Tulis judul kartu..."
                  value={newCardTitle}
                  onChange={(e) => setNewCardTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setAddingCard(false);
                  }}
                  autoFocus
                  rows={2}
                  className="text-sm min-h-[64px]"
                />
                <div className="flex items-center gap-2">
                  <label htmlFor={`add-card-prio-${list.id}`} className="sr-only">
                    Prioritas kartu baru
                  </label>
                  <select
                    id={`add-card-prio-${list.id}`}
                    value={newCardPriority}
                    onChange={(e) => setNewCardPriority(e.target.value as CardPriority)}
                    className="h-8 rounded-md border border-border-subtle bg-canvas px-2 text-xs text-ink"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_META[p].label}
                      </option>
                    ))}
                  </select>
                  <Button type="submit" size="sm" className="ml-auto h-8">
                    Tambah
                  </Button>
                  <button
                    type="button"
                    aria-label="Batal tambah kartu"
                    onClick={() => setAddingCard(false)}
                    className="h-8 w-8 grid place-items-center rounded-md hover:bg-recessed text-ink-muted hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddingCard(true)}
                className="w-full min-h-[38px] text-left px-2.5 py-1.5 rounded-lg text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface/80 flex items-center gap-1.5 transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah kartu</span>
              </button>
            )}
          </div>
        </section>
      )}
    </Draggable>
  );
}
