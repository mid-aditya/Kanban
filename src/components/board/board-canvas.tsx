"use client";
import { useState, useMemo, useTransition } from "react";
import { DragDropContext, Droppable, type DropResult } from "@hello-pangea/dnd";
import { useRouter } from "next/navigation";
import { ListColumn } from "./list-column";
import { CardModal } from "./card-modal";
import { createList, reorderLists } from "@/lib/actions/lists";
import { moveCard } from "@/lib/actions/cards";
import { useBoardStore } from "@/store/board-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Star, Archive, Copy, Trash2, MoreHorizontal, X, Filter as FilterIcon, EyeOff, ArrowUpDown, Lock, Globe } from "lucide-react";
import { updateBoardTitle, deleteBoard, archiveBoard, toggleStarBoard, copyBoard, setBoardVisibility } from "@/lib/actions/boards";
import { inviteBoardMember } from "@/lib/actions/card-extras";

type Props = {
  board: { id: string; title: string; imageFullUrl: string | null; imageThumbUrl: string | null; isStarred: boolean; isArchived: boolean; visibility: "private" | "public" };
  lists: any[];
  labels: any[];
  activities: any[];
  boardMembers: { id: string; name: string | null; image: string | null; email: string }[];
};

export function BoardCanvas({ board, lists: initialLists, labels, activities, boardMembers }: Props) {
  const router = useRouter();
  const [lists, setLists] = useState(initialLists);
  const [isPending, startTransition] = useTransition();
  const { filterKeyword, filterLabels, filterMembers, dueFilter, showArchived, cardSort, clearFilters, setDueFilter, setShowArchived, setCardSort } = useBoardStore();
  const [addingList, setAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [editingBoardTitle, setEditingBoardTitle] = useState(false);
  const [boardTitle, setBoardTitle] = useState(board.title);
  const [selectedCard, setSelectedCard] = useState<any | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");

  const filteredLists = useMemo(() => {
    const kw = filterKeyword.toLowerCase();
    const now = new Date(); now.setHours(0,0,0,0);
    const todayEnd = new Date(now); todayEnd.setHours(23,59,59,999);
    const weekEnd = new Date(now); weekEnd.setDate(weekEnd.getDate() + 7);

    return lists
      .filter((l: any) => showArchived || !l.isArchived)
      .map((list: any) => {
        let cards = list.cards.filter((c: any) => {
          if (!showArchived && c.isArchived) return false;
          const matchKw = !kw || c.title.toLowerCase().includes(kw) || (c.description ?? "").toLowerCase().includes(kw);
          const matchLabel = filterLabels.length === 0 || c.labels?.some((lb: any) => filterLabels.includes(lb.id));
          const matchMember = filterMembers.length === 0 || c.members?.some((m: any) => filterMembers.includes(m.id));
          let matchDue = true;
          if (dueFilter !== "all") {
            if (dueFilter === "no-date") matchDue = !c.dueDate;
            else if (!c.dueDate) matchDue = false;
            else {
              const d = new Date(c.dueDate); d.setHours(0,0,0,0);
              if (dueFilter === "overdue") matchDue = d < now && !c.isCompleted;
              else if (dueFilter === "today") matchDue = d.getTime() === now.getTime();
              else if (dueFilter === "week") matchDue = d >= now && d <= weekEnd;
            }
          }
          return matchKw && matchLabel && matchMember && matchDue;
        });

        // sort
        if (cardSort !== "position") {
          cards = [...cards].sort((a: any, b: any) => {
            if (cardSort === "due") {
              if (!a.dueDate && !b.dueDate) return 0;
              if (!a.dueDate) return 1;
              if (!b.dueDate) return -1;
              return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
            }
            if (cardSort === "title") return a.title.localeCompare(b.title);
            if (cardSort === "checklist") {
              const ap = (a.checklists?.reduce((s:number,ch:any)=>s+ch.items.filter((it:any)=>it.isCompleted).length,0) ?? 0) / Math.max(1, a.checklists?.reduce((s:number,ch:any)=>s+ch.items.length,0) ?? 0);
              const bp = (b.checklists?.reduce((s:number,ch:any)=>s+ch.items.filter((it:any)=>it.isCompleted).length,0) ?? 0) / Math.max(1, b.checklists?.reduce((s:number,ch:any)=>s+ch.items.length,0) ?? 0);
              return bp - ap;
            }
            return 0;
          });
        }

        return { ...list, cards };
      });
  }, [lists, filterKeyword, filterLabels, filterMembers, dueFilter, showArchived, cardSort]);

  function onDragEnd(result: DropResult) {
    const { destination, source, type } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;
    if (type === "LIST") {
      const reordered = Array.from(lists);
      const [moved] = reordered.splice(source.index, 1);
      reordered.splice(destination.index, 0, moved);
      setLists(reordered);
      startTransition(async () => { await reorderLists(board.id, reordered.map((l: any) => l.id)); router.refresh(); });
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
      await moveCard({ cardId, sourceListId, destListId, sourceIndex: source.index, destIndex: destination.index, boardId: board.id });
      router.refresh();
    });
  }

  async function handleAddList(e: React.FormEvent) {
    e.preventDefault();
    if (!newListTitle.trim()) return;
    const tempId = `temp-${Date.now()}`;
    const optimistic = { id: tempId, boardId: board.id, title: newListTitle.trim(), position: 999999, isArchived: false, cards: [] };
    setLists((prev: any) => [...prev, optimistic]);
    setNewListTitle(""); setAddingList(false);
    await createList(board.id, optimistic.title);
    router.refresh();
  }

  const bgStyle = board.imageFullUrl
    ? { backgroundImage: `url(${board.imageFullUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
    : { background: "#0A0A0A" };

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-56px)]" style={bgStyle}>
      <div className="h-14 shrink-0 flex items-center gap-2 px-3 bg-black/25 backdrop-blur-sm text-white">
        {editingBoardTitle ? (
          <form onSubmit={async (e) => { e.preventDefault(); await updateBoardTitle(board.id, boardTitle); setEditingBoardTitle(false); router.refresh(); }} className="flex gap-1">
            <Input value={boardTitle} onChange={(e) => setBoardTitle(e.target.value)} className="h-8 text-[#0A0A0A] w-[220px] bg-white" autoFocus />
            <Button size="sm" type="submit" className="h-8 bg-white text-[#0A0A0A]">Save</Button>
            <Button size="sm" type="button" variant="ghost" className="h-8 bg-white/20 text-white" onClick={() => setEditingBoardTitle(false)}>Batal</Button>
          </form>
        ) : (
          <button onClick={() => setEditingBoardTitle(true)} className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 font-medium text-sm flex items-center gap-2">
            {board.title}
            {board.isStarred && <Star className="h-3.5 w-3.5 fill-[#E8B44A] text-[#E8B44A]" />}
            {board.isArchived && <span className="text-xs bg-white/20 px-1.5 py-0.5 rounded-full">Arsip</span>}
          </button>
        )}

        <button onClick={async () => { await toggleStarBoard(board.id); router.refresh(); }} className={`h-8 w-8 grid place-items-center rounded-full ${board.isStarred ? "bg-[#E8B44A] text-[#0A0A0A]" : "bg-white/15 hover:bg-white/25"}`} title="Bintang">
          <Star className={`h-4 w-4 ${board.isStarred ? "fill-[#0A0A0A]" : ""}`} />
        </button>

        <span className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/15 text-white text-xs font-medium border border-white/10" title={board.visibility === "public" ? "Publik" : "Privat"}>
          {board.visibility === "public" ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
          {board.visibility === "public" ? "Publik" : "Privat"}
        </span>

        <div className="hidden md:flex items-center gap-1.5 ml-1">
          {boardMembers.slice(0, 5).map((m: any) => (
            <img key={m.id} src={m.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${m.name ?? m.email}`} alt={m.name ?? m.email} title={m.name ?? m.email} className="h-7 w-7 rounded-full border-2 border-white/30 object-cover" />
          ))}
          {boardMembers.length > 5 && <span className="h-7 w-7 rounded-full bg-white/20 grid place-items-center text-xs">+{boardMembers.length - 5}</span>}
        </div>

        <form onSubmit={async (e) => { e.preventDefault(); if (!inviteEmail.trim()) return; try { await inviteBoardMember(board.id, inviteEmail.trim()); setInviteEmail(""); router.refresh(); } catch (err: any) { alert(err.message); } }} className="hidden md:flex items-center gap-1 ml-2">
          <Input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="Undang email..." className="h-8 w-[180px] bg-white text-[#0A0A0A] text-xs" />
          <Button size="sm" type="submit" className="h-8 bg-white text-[#0A0A0A] hover:bg-white/90">Undang</Button>
        </form>

        <div className="flex-1" />

        {(filterKeyword || filterLabels.length > 0 || filterMembers.length > 0 || dueFilter !== "all") && (
          <div className="hidden md:flex items-center gap-2 text-xs bg-white text-[#0A0A0A] px-2.5 py-1 rounded-full">
            <FilterIcon className="h-3.5 w-3.5" /> Filter aktif
            <button onClick={clearFilters} className="ml-1 underline">Hapus</button>
          </div>
        )}

        <div className="relative">
          <button onClick={() => setMenuOpen(!menuOpen)} className="h-8 w-8 grid place-items-center rounded-full bg-white/15 hover:bg-white/25">
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-10 w-64 bg-white rounded-xl shadow-xl border z-20 py-2 text-[#0A0A0A]">
              <div className="px-3 py-2 font-medium text-sm flex justify-between">Menu papan <button onClick={() => setMenuOpen(false)}><X className="h-4 w-4" /></button></div>
              <div className="px-3 space-y-1">
                <div className="md:hidden flex gap-1">
                  <Input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="Email anggota" className="h-8 text-xs flex-1" />
                  <Button size="sm" className="h-8" onClick={async () => { try { await inviteBoardMember(board.id, inviteEmail.trim()); setInviteEmail(""); router.refresh(); } catch (e: any) { alert(e.message); } }}>Undang</Button>
                </div>
                <div className="border-b pb-2 mb-2">
                  <p className="text-[11px] font-mono tracking-[0.1em] text-[#8A8A8A] px-3 py-1">Visibilitas</p>
                  <button onClick={async () => { await setBoardVisibility(board.id, "private"); router.refresh(); }} className={`w-full text-left px-3 py-2 text-sm rounded-lg flex gap-2 items-center ${board.visibility === "private" ? "bg-[#0A0A0A] text-white" : "hover:bg-[#FCFCF9]"}`}><Lock className="h-4 w-4" /> Privat — hanya anggota</button>
                  <button onClick={async () => { await setBoardVisibility(board.id, "public"); router.refresh(); }} className={`w-full text-left px-3 py-2 text-sm rounded-lg flex gap-2 items-center ${board.visibility === "public" ? "bg-[#0A0A0A] text-white" : "hover:bg-[#FCFCF9]"}`}><Globe className="h-4 w-4" /> Publik — semua orang bisa lihat</button>
                </div>
                <button onClick={async () => { setMenuOpen(false); await copyBoard(board.id); router.refresh(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-[#FCFCF9] rounded-lg flex gap-2"><Copy className="h-4 w-4" /> Salin papan</button>
                <button onClick={async () => { setMenuOpen(false); await archiveBoard(board.id, !board.isArchived); router.refresh(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-[#FCFCF9] rounded-lg flex gap-2">
                  <Archive className="h-4 w-4" /> {board.isArchived ? "Buka arsip" : "Arsipkan papan"}
                </button>
                <button onClick={async () => { if (!confirm(`Hapus papan "${board.title}" permanen?`)) return; setMenuOpen(false); await deleteBoard(board.id); router.push("/boards"); }} className="w-full text-left px-3 py-2 text-sm hover:bg-red-50 text-red-600 rounded-lg flex gap-2"><Trash2 className="h-4 w-4" /> Hapus papan</button>
                <div className="border-t pt-2 mt-2 space-y-2">
                  <p className="text-xs font-medium">Aktivitas</p>
                  <div className="max-h-40 overflow-auto space-y-1">
                    {activities.slice(0, 10).map((a: any) => (
                      <div key={a.id} className="text-xs text-[#6B6B6B] border-b border-black/5 pb-1">{a.details} <span className="text-[10px]">{new Date(a.createdAt).toLocaleString("id-ID")}</span></div>
                    ))}
                    {activities.length === 0 && <p className="text-xs text-[#8A8A8A]">Belum ada aktivitas</p>}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Filter bar */}
      <div className="px-3 py-2 flex gap-2 flex-wrap items-center bg-black/15 backdrop-blur-sm">
        {labels.length > 0 && labels.map((lb: any) => {
          const active = filterLabels.includes(lb.id);
          return (
            <button key={lb.id} onClick={() => useBoardStore.getState().toggleLabel(lb.id)}
              className={`h-7 px-2.5 rounded-full text-xs font-medium border ${active ? "text-white border-transparent" : "bg-white/15 text-white border-white/20 hover:bg-white/25"}`}
              style={active ? { background: lb.color, borderColor: lb.color } : {}}>
              {lb.name || lb.color}
            </button>
          );
        })}
        {boardMembers.length > 0 && (
          <div className="flex gap-1 items-center">
            <span className="text-[11px] text-white/70 hidden lg:inline">Anggota:</span>
            {boardMembers.map((m: any) => {
              const active = filterMembers.includes(m.id);
              return (
                <button key={m.id} onClick={() => useBoardStore.getState().toggleMember(m.id)} title={m.name ?? m.email} className={`h-7 w-7 rounded-full border-2 overflow-hidden ${active ? "border-[#E8B44A] ring-2 ring-[#E8B44A]/40" : "border-white/30"}`}>
                  <img src={m.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${m.name ?? m.email}`} alt="" className="h-full w-full object-cover" />
                </button>
              );
            })}
          </div>
        )}
        <select value={dueFilter} onChange={(e) => setDueFilter(e.target.value as any)} className="h-7 rounded-full bg-white/15 text-white border border-white/20 text-xs px-2">
          <option value="all" className="text-black">Semua tanggal</option>
          <option value="overdue" className="text-black">Terlambat</option>
          <option value="today" className="text-black">Hari ini</option>
          <option value="week" className="text-black">7 hari ke depan</option>
          <option value="no-date" className="text-black">Tanpa tanggal</option>
        </select>
        <div className="flex items-center gap-1 bg-white/15 rounded-full px-1 py-0.5 border border-white/20">
          <ArrowUpDown className="h-3 w-3 text-white ml-1" />
          <select value={cardSort} onChange={(e) => setCardSort(e.target.value as any)} className="h-6 bg-transparent text-white text-xs pr-1 outline-none">
            <option value="position" className="text-black">Urut manual</option>
            <option value="due" className="text-black">Tanggal</option>
            <option value="title" className="text-black">Judul A-Z</option>
            <option value="checklist" className="text-black">Checklist</option>
          </select>
        </div>
        <button onClick={() => setShowArchived(!showArchived)} className={`h-7 px-2.5 rounded-full text-xs border flex items-center gap-1 ${showArchived ? "bg-white text-[#0A0A0A] border-white" : "bg-white/15 text-white border-white/20"}`}>
          <EyeOff className="h-3 w-3" /> {showArchived ? "Sembunyikan arsip" : "Tampilkan arsip"}
        </button>
        {(filterKeyword || filterLabels.length > 0 || filterMembers.length > 0 || dueFilter !== "all") && (
          <button onClick={clearFilters} className="h-7 px-3 rounded-full text-xs bg-white text-[#0A0A0A] font-medium">Hapus filter</button>
        )}
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="board" type="LIST" direction="horizontal">
          {(provided) => (
            <div ref={provided.innerRef} {...provided.droppableProps} className="flex gap-3 p-3 overflow-x-auto trello-scrollbar flex-1 items-start">
              {filteredLists.map((list: any, index: number) => (
                <ListColumn key={list.id} list={list} index={index} boardId={board.id} labels={labels} boardMembers={boardMembers} onCardClick={setSelectedCard} onListsChange={setLists} />
              ))}
              {provided.placeholder}
              <div className="shrink-0 w-[272px]">
                {addingList ? (
                  <form onSubmit={handleAddList} className="bg-[#FCFCF9] rounded-2xl p-3 shadow-sm border border-black/10">
                    <Input placeholder="Judul daftar..." value={newListTitle} onChange={(e) => setNewListTitle(e.target.value)} autoFocus className="bg-white" required />
                    <div className="flex gap-2 mt-2">
                      <Button type="submit" size="sm" className="bg-[#0A0A0A] text-white rounded-full">Tambah daftar</Button>
                      <button type="button" onClick={() => setAddingList(false)} className="h-8 w-8 grid place-items-center rounded-full hover:bg-black/5"><X className="h-4 w-4" /></button>
                    </div>
                  </form>
                ) : (
                  <button onClick={() => setAddingList(true)} className="w-full h-11 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-sm font-medium text-left px-4 backdrop-blur-sm border border-white/10">
                    + Tambah daftar
                  </button>
                )}
              </div>
            </div>
          )}
        </Droppable>
      </DragDropContext>

      {selectedCard && (
        <CardModal
          card={selectedCard}
          boardId={board.id}
          labels={labels}
          activities={activities}
          boardMembers={boardMembers}
          onCloseAction={() => setSelectedCard(null)}
          onUpdateAction={(updated) => {
            setLists((prev: any) => prev.map((l: any) => ({ ...l, cards: l.cards.map((c: any) => (c.id === updated.id ? { ...c, ...updated } : c)) })));
            setSelectedCard((prev: any) => (prev ? { ...prev, ...updated } : null));
          }}
        />
      )}
    </div>
  );
}
