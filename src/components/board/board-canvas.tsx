"use client";
import { useState, useMemo, useTransition, useEffect, useRef } from "react";
import { DragDropContext, Droppable, type DropResult } from "@hello-pangea/dnd";
import { useRouter, useSearchParams } from "next/navigation";
import { ListColumn } from "./list-column";
import { CardModal } from "./card-modal";
import { BoardTableView } from "./board-table-view";
import { BoardCalendarView } from "./board-calendar-view";
import { createList, reorderLists } from "@/lib/actions/lists";
import { moveCard } from "@/lib/actions/cards";
import { useBoardStore, type BoardView } from "@/store/board-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Star,
  Archive,
  Copy,
  Trash2,
  MoreHorizontal,
  X,
  EyeOff,
  ArrowUpDown,
  Lock,
  Globe,
  Columns3,
  Table2,
  CalendarDays,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import {
  updateBoardTitle,
  updateBoardBackground,
  deleteBoard,
  archiveBoard,
  toggleStarBoard,
  copyBoard,
  setBoardVisibility,
} from "@/lib/actions/boards";
import { inviteBoardMember } from "@/lib/actions/card-extras";
import { BOARD_BACKGROUND_SWATCHES, type CardPriority } from "@/lib/templates";
import { PRIORITY_META, PRIORITY_ORDER } from "@/lib/priority";

type Props = {
  board: {
    id: string;
    title: string;
    backgroundColor?: string | null;
    imageFullUrl: string | null;
    imageThumbUrl: string | null;
    isStarred: boolean;
    isArchived: boolean;
    visibility: "private" | "public";
  };
  lists: any[];
  labels: any[];
  activities: any[];
  boardMembers: { id: string; name: string | null; image: string | null; email: string }[];
  currentUserId: string;
};

const VIEW_TABS: { id: BoardView; label: string; icon: typeof Columns3 }[] = [
  { id: "kanban", label: "Kanban", icon: Columns3 },
  { id: "table", label: "Tabel", icon: Table2 },
  { id: "calendar", label: "Kalender", icon: CalendarDays },
];

export function BoardCanvas({
  board,
  lists: initialLists,
  labels,
  activities,
  boardMembers,
  currentUserId,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [lists, setLists] = useState(initialLists);
  const [, startTransition] = useTransition();
  const {
    filterKeyword,
    filterLabels,
    filterMembers,
    filterPriorities,
    dueFilter,
    showArchived,
    cardSort,
    boardView,
    setBoardView,
    clearFilters,
    setDueFilter,
    setShowArchived,
    setCardSort,
    toggleLabel,
    toggleMember,
    togglePriority,
  } = useBoardStore();

  const [addingList, setAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [editingBoardTitle, setEditingBoardTitle] = useState(false);
  const [boardTitle, setBoardTitle] = useState(board.title);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [confirmDeleteBoard, setConfirmDeleteBoard] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteStatus, setInviteStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Sync lists when server refreshes
  useEffect(() => {
    setLists(initialLists);
  }, [initialLists]);

  useEffect(() => {
    setBoardTitle(board.title);
  }, [board.title]);

  // Open card directly when ?card=<id> is in URL
  useEffect(() => {
    const cardParam = searchParams.get("card");
    if (cardParam) setSelectedCardId(cardParam);
  }, [searchParams]);

  // Escape & outside click for board menu
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setConfirmDeleteBoard(false);
      }
    };
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setConfirmDeleteBoard(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onOutside);
    };
  }, [menuOpen]);

  const selectedCard = useMemo(() => {
    if (!selectedCardId) return null;
    for (const l of lists) {
      const found = l.cards.find((c: any) => c.id === selectedCardId);
      if (found) return found;
    }
    return null;
  }, [lists, selectedCardId]);

  const activeFilterCount =
    (filterKeyword ? 1 : 0) +
    filterLabels.length +
    filterMembers.length +
    filterPriorities.length +
    (dueFilter !== "all" ? 1 : 0);

  const filteredLists = useMemo(() => {
    const kw = filterKeyword.toLowerCase();
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const weekEnd = new Date(now);
    weekEnd.setDate(weekEnd.getDate() + 7);

    return lists
      .filter((l: any) => showArchived || !l.isArchived)
      .map((list: any) => {
        let cards = list.cards.filter((c: any) => {
          if (!showArchived && c.isArchived) return false;
          const matchKw =
            !kw ||
            c.title.toLowerCase().includes(kw) ||
            (c.description ?? "").toLowerCase().includes(kw);
          const matchLabel =
            filterLabels.length === 0 || c.labels?.some((lb: any) => filterLabels.includes(lb.id));
          const matchMember =
            filterMembers.length === 0 || c.members?.some((m: any) => filterMembers.includes(m.id));
          const matchPriority =
            filterPriorities.length === 0 ||
            filterPriorities.includes((c.priority || "none") as CardPriority);
          let matchDue = true;
          if (dueFilter !== "all") {
            if (dueFilter === "no-date") matchDue = !c.dueDate;
            else if (!c.dueDate) matchDue = false;
            else {
              const d = new Date(c.dueDate);
              d.setHours(0, 0, 0, 0);
              if (dueFilter === "overdue") matchDue = d < now && !c.isCompleted;
              else if (dueFilter === "today") matchDue = d.getTime() === now.getTime();
              else if (dueFilter === "week") matchDue = d >= now && d <= weekEnd;
            }
          }
          return matchKw && matchLabel && matchMember && matchPriority && matchDue;
        });

        if (cardSort !== "position") {
          cards = [...cards].sort((a: any, b: any) => {
            if (cardSort === "priority") {
              const ap = PRIORITY_ORDER[(a.priority || "none") as CardPriority] ?? 0;
              const bp = PRIORITY_ORDER[(b.priority || "none") as CardPriority] ?? 0;
              return bp - ap;
            }
            if (cardSort === "due") {
              if (!a.dueDate && !b.dueDate) return 0;
              if (!a.dueDate) return 1;
              if (!b.dueDate) return -1;
              return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
            }
            if (cardSort === "title") return a.title.localeCompare(b.title);
            if (cardSort === "checklist") {
              const ap =
                (a.checklists?.reduce(
                  (s: number, ch: any) => s + ch.items.filter((it: any) => it.isCompleted).length,
                  0
                ) ?? 0) /
                Math.max(
                  1,
                  a.checklists?.reduce((s: number, ch: any) => s + ch.items.length, 0) ?? 0
                );
              const bp =
                (b.checklists?.reduce(
                  (s: number, ch: any) => s + ch.items.filter((it: any) => it.isCompleted).length,
                  0
                ) ?? 0) /
                Math.max(
                  1,
                  b.checklists?.reduce((s: number, ch: any) => s + ch.items.length, 0) ?? 0
                );
              return bp - ap;
            }
            return 0;
          });
        }

        return { ...list, cards };
      });
  }, [
    lists,
    filterKeyword,
    filterLabels,
    filterMembers,
    filterPriorities,
    dueFilter,
    showArchived,
    cardSort,
  ]);

  function onDragEnd(result: DropResult) {
    const { destination, source, type } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;
    if (type === "LIST") {
      const reordered = Array.from(lists);
      const [moved] = reordered.splice(source.index, 1);
      reordered.splice(destination.index, 0, moved);
      setLists(reordered);
      startTransition(async () => {
        await reorderLists(
          board.id,
          reordered.map((l: any) => l.id)
        );
        router.refresh();
      });
      return;
    }
    const sourceListId = source.droppableId;
    const destListId = destination.droppableId;
    const cardId = result.draggableId;
    const newLists = lists.map((l: any) => ({ ...l, cards: [...l.cards] }));
    const sourceList = newLists.find((l: any) => l.id === sourceListId);
    const destList = newLists.find((l: any) => l.id === destListId);
    if (!sourceList || !destList) return;
    const [movedCard] = sourceList.cards.splice(source.index, 1);
    if (sourceListId === destListId) sourceList.cards.splice(destination.index, 0, movedCard);
    else destList.cards.splice(destination.index, 0, { ...movedCard, listId: destListId });
    setLists(newLists);
    startTransition(async () => {
      await moveCard({
        cardId,
        sourceListId,
        destListId,
        sourceIndex: source.index,
        destIndex: destination.index,
        boardId: board.id,
      });
      router.refresh();
    });
  }

  async function handleAddList(e: React.FormEvent) {
    e.preventDefault();
    if (!newListTitle.trim()) return;
    const titleClean = newListTitle.trim();
    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      boardId: board.id,
      title: titleClean,
      position: 999999,
      wipLimit: null,
      isArchived: false,
      cards: [],
    };
    setLists((prev: any) => [...prev, optimistic]);
    setNewListTitle("");
    setAddingList(false);
    await createList(board.id, titleClean);
    router.refresh();
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviteStatus(null);
    try {
      await inviteBoardMember(board.id, inviteEmail.trim());
      setInviteEmail("");
      setInviteStatus({ type: "ok", text: "Anggota ditambahkan ke papan." });
      router.refresh();
    } catch (err: any) {
      setInviteStatus({ type: "err", text: err?.message ?? "Gagal mengundang anggota." });
    }
  }

  const hasPhoto = Boolean(board.imageFullUrl);
  const canvasStyle = hasPhoto
    ? {
        backgroundImage: `linear-gradient(rgba(20,19,18,0.45), rgba(20,19,18,0.55)), url(${board.imageFullUrl})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }
    : board.backgroundColor
    ? { backgroundColor: board.backgroundColor }
    : undefined;

  return (
    <div
      className={`flex flex-col min-h-[calc(100vh-56px)] ${!canvasStyle ? "bg-canvas" : ""}`}
      style={canvasStyle}
    >
      {/* Board Header Bar (always high-contrast Tactile Studio surface) */}
      <div className="shrink-0 bg-surface/95 text-ink border-b border-border-subtle px-3 sm:px-4 py-2.5 flex flex-wrap items-center gap-2">
        {editingBoardTitle ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!boardTitle.trim()) return;
              await updateBoardTitle(board.id, boardTitle.trim());
              setEditingBoardTitle(false);
              router.refresh();
            }}
            className="flex items-center gap-1.5"
          >
            <label htmlFor="edit-board-title" className="sr-only">
              Judul papan
            </label>
            <Input
              id="edit-board-title"
              value={boardTitle}
              onChange={(e) => setBoardTitle(e.target.value)}
              className="h-9 w-[220px]"
              autoFocus
            />
            <Button size="sm" type="submit">
              Simpan
            </Button>
            <Button
              size="sm"
              type="button"
              variant="outline"
              onClick={() => {
                setBoardTitle(board.title);
                setEditingBoardTitle(false);
              }}
            >
              Batal
            </Button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setEditingBoardTitle(true)}
            className="px-2.5 py-1.5 rounded-lg hover:bg-recessed font-display text-xl sm:text-2xl leading-none text-ink flex items-center gap-2"
          >
            <span>{board.title}</span>
            {board.isArchived && (
              <span className="font-mono text-[11px] bg-danger-bg text-danger px-2 py-0.5 rounded">
                Arsip
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={async () => {
            await toggleStarBoard(board.id);
            router.refresh();
          }}
          aria-label={board.isStarred ? "Hapus bintang papan" : "Tandai bintang papan"}
          aria-pressed={board.isStarred}
          className={`h-9 w-9 grid place-items-center rounded-lg border transition-colors ${
            board.isStarred
              ? "bg-terracotta/15 border-terracotta text-terracotta"
              : "bg-canvas border-border-subtle text-ink-muted hover:text-ink hover:bg-recessed"
          }`}
        >
          <Star className={`h-4 w-4 ${board.isStarred ? "fill-current" : ""}`} aria-hidden="true" />
        </button>

        <span className="hidden lg:inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-canvas border border-border-subtle text-xs font-medium text-ink-muted">
          {board.visibility === "public" ? (
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{board.visibility === "public" ? "Publik" : "Privat"}</span>
        </span>

        {/* Multi-View Switcher */}
        <div
          role="tablist"
          aria-label="Tampilan papan"
          className="inline-flex items-center rounded-lg border border-border-subtle bg-canvas p-0.5 sm:ml-2"
        >
          {VIEW_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = boardView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setBoardView(tab.id)}
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-md text-xs font-medium transition-colors ${
                  active
                    ? "bg-ink text-canvas"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1" />

        {/* Filter toggle button */}
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-medium transition-colors ${
            filtersOpen || activeFilterCount > 0
              ? "bg-terracotta text-terracotta-ink border-terracotta"
              : "bg-canvas text-ink border-border-subtle hover:bg-recessed"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Filter</span>
          {activeFilterCount > 0 && (
            <span className="font-mono text-[11px] bg-black/20 px-1.5 rounded">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Board Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              setMenuOpen((v) => !v);
              setConfirmDeleteBoard(false);
            }}
            aria-label="Menu papan"
            aria-expanded={menuOpen}
            className="h-9 w-9 grid place-items-center rounded-lg border border-border-subtle bg-canvas text-ink hover:bg-recessed"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-11 w-[310px] max-w-[90vw] bg-surface text-ink rounded-xl shadow-2xl border border-border-subtle z-40 p-4 space-y-4 max-h-[80vh] overflow-y-auto studio-scrollbar">
              <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                <span className="text-sm font-semibold">Pengaturan papan</span>
                <button
                  type="button"
                  aria-label="Tutup menu papan"
                  onClick={() => setMenuOpen(false)}
                  className="h-8 w-8 grid place-items-center rounded-md hover:bg-recessed"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Invite member */}
              <form onSubmit={handleInvite} className="space-y-2">
                <label htmlFor="board-invite-email" className="block text-xs font-medium text-ink">
                  Undang anggota ke papan
                </label>
                <div className="flex gap-1.5">
                  <Input
                    id="board-invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="email@domain.com"
                    className="h-9 text-xs flex-1"
                  />
                  <Button size="sm" type="submit" className="h-9">
                    Undang
                  </Button>
                </div>
                {inviteStatus && (
                  <p
                    role={inviteStatus.type === "err" ? "alert" : "status"}
                    className={`text-xs font-medium ${
                      inviteStatus.type === "err" ? "text-danger" : "text-olive"
                    }`}
                  >
                    {inviteStatus.text}
                  </p>
                )}
              </form>

              {/* Background swatches */}
              <div className="space-y-2 pt-2 border-t border-border-subtle">
                <p className="text-xs font-medium text-ink">Latar papan</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {BOARD_BACKGROUND_SWATCHES.map((sw) => (
                    <button
                      key={sw.value}
                      type="button"
                      aria-label={`Ubah latar ke ${sw.name}`}
                      onClick={async () => {
                        await updateBoardBackground(board.id, {
                          backgroundColor: sw.value,
                          imageThumbUrl: null,
                          imageFullUrl: null,
                        });
                        router.refresh();
                      }}
                      className={`h-8 rounded-md border ${
                        !board.imageFullUrl && board.backgroundColor === sw.value
                          ? "ring-2 ring-terracotta ring-offset-1 ring-offset-surface"
                          : "border-border-subtle"
                      }`}
                      style={{ backgroundColor: sw.value }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await updateBoardBackground(board.id, {
                      backgroundColor: null,
                      imageThumbUrl: null,
                      imageFullUrl: null,
                    });
                    router.refresh();
                  }}
                  className="text-xs text-ink-muted hover:text-ink underline underline-offset-4"
                >
                  Gunakan latar kanvas default
                </button>
              </div>

              {/* Visibility */}
              <div className="space-y-1.5 pt-2 border-t border-border-subtle">
                <p className="text-xs font-medium text-ink">Visibilitas</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await setBoardVisibility(board.id, "private");
                      router.refresh();
                    }}
                    className={`px-2.5 py-2 text-xs font-medium rounded-lg border flex items-center justify-center gap-1.5 ${
                      board.visibility === "private"
                        ? "bg-ink text-canvas border-ink"
                        : "bg-canvas text-ink border-border-subtle hover:bg-recessed"
                    }`}
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Privat</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await setBoardVisibility(board.id, "public");
                      router.refresh();
                    }}
                    className={`px-2.5 py-2 text-xs font-medium rounded-lg border flex items-center justify-center gap-1.5 ${
                      board.visibility === "public"
                        ? "bg-ink text-canvas border-ink"
                        : "bg-canvas text-ink border-border-subtle hover:bg-recessed"
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Publik</span>
                  </button>
                </div>
              </div>

              {/* Board actions */}
              <div className="space-y-1 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={async () => {
                    setMenuOpen(false);
                    const copy = await copyBoard(board.id);
                    router.push(`/b/${copy.id}`);
                    router.refresh();
                  }}
                  className="w-full text-left px-2.5 py-2 text-xs font-medium hover:bg-recessed rounded-lg flex gap-2 items-center"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin papan</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setMenuOpen(false);
                    await archiveBoard(board.id, !board.isArchived);
                    router.refresh();
                  }}
                  className="w-full text-left px-2.5 py-2 text-xs font-medium hover:bg-recessed rounded-lg flex gap-2 items-center"
                >
                  <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{board.isArchived ? "Buka arsip papan" : "Arsipkan papan"}</span>
                </button>

                {!confirmDeleteBoard ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteBoard(true)}
                    className="w-full text-left px-2.5 py-2 text-xs font-medium hover:bg-danger-bg text-danger rounded-lg flex gap-2 items-center"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus papan</span>
                  </button>
                ) : (
                  <div className="p-2.5 rounded-lg bg-danger-bg space-y-2">
                    <p className="text-xs text-danger font-medium">
                      Hapus papan &quot;{board.title}&quot; permanen?
                    </p>
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="destructive"
                        className="flex-1 h-8"
                        onClick={async () => {
                          setMenuOpen(false);
                          await deleteBoard(board.id);
                          router.push("/boards");
                          router.refresh();
                        }}
                      >
                        Hapus
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8"
                        onClick={() => setConfirmDeleteBoard(false)}
                      >
                        Batal
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Activity log */}
              <div className="pt-2 border-t border-border-subtle space-y-2">
                <p className="text-xs font-semibold text-ink">Aktivitas terbaru</p>
                <div className="max-h-40 overflow-y-auto studio-scrollbar space-y-1.5">
                  {activities.slice(0, 10).map((a: any) => (
                    <div
                      key={a.id}
                      className="text-xs text-ink-muted border-b border-border-subtle/50 pb-1.5"
                    >
                      <p className="text-ink">{a.details}</p>
                      <p className="font-mono text-[10px] text-ink-muted mt-0.5">
                        {new Date(a.createdAt).toLocaleString("id-ID")}
                      </p>
                    </div>
                  ))}
                  {activities.length === 0 && (
                    <p className="text-xs text-ink-muted">Belum ada aktivitas tercatat.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Filter & Sort Bar */}
      {(filtersOpen || activeFilterCount > 0) && (
        <div className="shrink-0 px-3 sm:px-4 py-2.5 flex flex-wrap gap-2 items-center bg-surface/95 border-b border-border-subtle text-ink">
          {/* Priority filters */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted mr-1">
              Prioritas:
            </span>
            {(["urgent", "high", "medium", "low"] as CardPriority[]).map((p) => {
              const active = filterPriorities.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={active}
                  onClick={() => togglePriority(p)}
                  className={`h-7 px-2 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? PRIORITY_META[p].badgeClass
                      : "bg-canvas text-ink-muted border-border-subtle hover:text-ink"
                  }`}
                >
                  {PRIORITY_META[p].short}
                </button>
              );
            })}
          </div>

          {/* Label filters */}
          {labels.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted mr-1">
                Label:
              </span>
              {labels.map((lb: any) => {
                const active = filterLabels.includes(lb.id);
                return (
                  <button
                    key={lb.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleLabel(lb.id)}
                    className={`h-7 px-2 rounded-md text-xs font-medium border transition-colors ${
                      active
                        ? "text-white border-transparent"
                        : "bg-canvas text-ink-muted border-border-subtle hover:text-ink"
                    }`}
                    style={active ? { backgroundColor: lb.color } : undefined}
                  >
                    {lb.name || lb.color}
                  </button>
                );
              })}
            </div>
          )}

          {/* Member filters */}
          {boardMembers.length > 0 && (
            <div className="flex items-center gap-1">
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-muted mr-1">
                Anggota:
              </span>
              {boardMembers.map((m: any) => {
                const active = filterMembers.includes(m.id);
                const ch = (m.name || m.email || "U")[0]?.toUpperCase() || "U";
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-label={`Filter anggota ${m.name ?? m.email}`}
                    aria-pressed={active}
                    onClick={() => toggleMember(m.id)}
                    className={`h-7 w-7 rounded-full border-2 font-mono text-[11px] font-medium grid place-items-center transition-colors ${
                      active
                        ? "border-terracotta bg-terracotta text-terracotta-ink"
                        : "border-border-subtle bg-canvas text-ink hover:border-border-strong"
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          )}

          <label htmlFor="filter-due" className="sr-only">
            Filter tanggal jatuh tempo
          </label>
          <select
            id="filter-due"
            value={dueFilter}
            onChange={(e) => setDueFilter(e.target.value as any)}
            className="h-7 rounded-md bg-canvas text-ink border border-border-subtle text-xs px-2"
          >
            <option value="all">Semua tenggat</option>
            <option value="overdue">Terlambat</option>
            <option value="today">Hari ini</option>
            <option value="week">7 hari ke depan</option>
            <option value="no-date">Tanpa tanggal</option>
          </select>

          <div className="inline-flex items-center gap-1 h-7 rounded-md bg-canvas border border-border-subtle px-2">
            <ArrowUpDown className="h-3 w-3 text-ink-muted" aria-hidden="true" />
            <label htmlFor="filter-sort" className="sr-only">
              Urutkan kartu
            </label>
            <select
              id="filter-sort"
              value={cardSort}
              onChange={(e) => setCardSort(e.target.value as any)}
              className="bg-transparent text-ink text-xs focus:outline-none"
            >
              <option value="position">Urut manual</option>
              <option value="priority">Prioritas tertinggi</option>
              <option value="due">Tenggat terdekat</option>
              <option value="title">Judul A-Z</option>
              <option value="checklist">Progress checklist</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            aria-pressed={showArchived}
            className={`h-7 px-2.5 rounded-md text-xs font-medium border inline-flex items-center gap-1.5 ${
              showArchived
                ? "bg-ink text-canvas border-ink"
                : "bg-canvas text-ink-muted border-border-subtle hover:text-ink"
            }`}
          >
            <EyeOff className="h-3 w-3" aria-hidden="true" />
            <span>{showArchived ? "Sembunyikan arsip" : "Tampilkan arsip"}</span>
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-7 px-2.5 rounded-md text-xs font-medium bg-danger-bg text-danger hover:opacity-90"
            >
              Reset filter
            </button>
          )}
        </div>
      )}

      {/* Main View Content */}
      {boardView === "kanban" && (
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="board" type="LIST" direction="horizontal">
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="flex gap-3.5 p-3 sm:p-4 overflow-x-auto studio-scrollbar flex-1 items-start"
              >
                {filteredLists.map((list: any, index: number) => (
                  <ListColumn
                    key={list.id}
                    list={list}
                    index={index}
                    boardId={board.id}
                    onCardClick={(c: any) => setSelectedCardId(c.id)}
                    onListsChange={setLists}
                  />
                ))}
                {provided.placeholder}

                <div className="shrink-0 w-[284px]">
                  {addingList ? (
                    <form
                      onSubmit={handleAddList}
                      className="bg-surface text-ink rounded-xl p-3 border border-border-subtle space-y-2.5 shadow-sm"
                    >
                      <label htmlFor="new-list-title" className="sr-only">
                        Judul daftar baru
                      </label>
                      <Input
                        id="new-list-title"
                        placeholder="Judul daftar baru..."
                        value={newListTitle}
                        onChange={(e) => setNewListTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") setAddingList(false);
                        }}
                        autoFocus
                        required
                      />
                      <div className="flex gap-2">
                        <Button type="submit" size="sm">
                          Tambah daftar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setAddingList(false)}
                        >
                          Batal
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingList(true)}
                      className="w-full min-h-[44px] rounded-xl bg-surface/90 hover:bg-surface text-ink text-sm font-medium text-left px-4 border border-dashed border-border-strong/70 flex items-center gap-2 transition-colors"
                    >
                      <Plus className="h-4 w-4 text-terracotta" aria-hidden="true" />
                      <span>Tambah daftar</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}

      {boardView === "table" && (
        <div className="flex-1">
          <BoardTableView
            boardId={board.id}
            lists={filteredLists}
            allLists={lists}
            onCardClick={(c) => setSelectedCardId(c.id)}
            onListsChange={setLists}
          />
        </div>
      )}

      {boardView === "calendar" && (
        <div className="flex-1">
          <BoardCalendarView
            lists={filteredLists}
            onCardClick={(c) => setSelectedCardId(c.id)}
          />
        </div>
      )}

      {selectedCard && (
        <CardModal
          card={selectedCard}
          boardId={board.id}
          lists={lists}
          labels={labels}
          activities={activities}
          boardMembers={boardMembers}
          currentUserId={currentUserId}
          onCloseAction={() => setSelectedCardId(null)}
          onUpdateAction={(updated) => {
            setLists((prev: any) =>
              prev.map((l: any) => ({
                ...l,
                cards: l.cards.map((c: any) =>
                  c.id === selectedCard.id ? { ...c, ...updated } : c
                ),
              }))
            );
          }}
          onMoveListAction={(destListId) => {
            setLists((prev: any) => {
              let moved: any = null;
              const removed = prev.map((l: any) => {
                if (l.id !== selectedCard.listId) return l;
                const found = l.cards.find((c: any) => c.id === selectedCard.id);
                if (found) moved = { ...found, listId: destListId };
                return { ...l, cards: l.cards.filter((c: any) => c.id !== selectedCard.id) };
              });
              if (!moved) return prev;
              return removed.map((l: any) =>
                l.id === destListId ? { ...l, cards: [...l.cards, moved] } : l
              );
            });
          }}
        />
      )}
    </div>
  );
}
