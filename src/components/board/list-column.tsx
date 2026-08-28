"use client";
import { useState } from "react";
import { Draggable, Droppable } from "@hello-pangea/dnd";
import { useRouter } from "next/navigation";
import { MoreHorizontal, X, Copy, Archive, Trash2, Calendar, Paperclip, MessageCircle, CheckSquare, User, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createCard, toggleCardComplete } from "@/lib/actions/cards";
import { updateListTitle, archiveList, deleteList, copyList } from "@/lib/actions/lists";

function CardBadges({ card, onToggleComplete }: { card: any; onToggleComplete?: () => void }) {
  const total = card.checklists?.reduce((s: number, ch: any) => s + ch.items.length, 0) ?? 0;
  const done = card.checklists?.reduce((s: number, ch: any) => s + ch.items.filter((it: any) => it.isCompleted).length, 0) ?? 0;
  const isOverdue = card.dueDate && !card.isCompleted && new Date(card.dueDate) < new Date(new Date().setHours(0, 0, 0, 0));
  const isDueSoon = card.dueDate && !card.isCompleted && !isOverdue && new Date(card.dueDate).getTime() - Date.now() < 2 * 24 * 60 * 60 * 1000;
  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-2">
      {card.dueDate && (
        <button
          onClick={(e) => { e.stopPropagation(); onToggleComplete?.(); }}
          title={card.isCompleted ? "Tandai belum selesai" : "Tandai selesai"}
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium border ${card.isCompleted ? "bg-[#1f845a] text-white border-[#1f845a]" : isOverdue ? "bg-[#ffebe6] text-[#ae2a19] border-[#ffebe6]" : isDueSoon ? "bg-[#fff0b3] text-[#7f5f01] border-[#fff0b3]" : "bg-[#091e420f] text-[#626f86] border-transparent"}`}
        >
          <Clock className="h-3 w-3" />
          {new Date(card.dueDate).toLocaleDateString("id-ID", { month: "short", day: "numeric" })}
          {card.isCompleted && <span className="ml-0.5">✓</span>}
        </button>
      )}
      {total > 0 && (
        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] ${done === total && total > 0 ? "bg-[#1f845a] text-white" : "bg-[#091e420f] text-[#626f86]"}`}>
          <CheckSquare className="h-3 w-3" /> {done}/{total}
        </span>
      )}
      {card.comments?.length > 0 && <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#091e420f] text-[#626f86] text-[11px]"><MessageCircle className="h-3 w-3" /> {card.comments.length}</span>}
      {card.attachments?.length > 0 && <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#091e420f] text-[#626f86] text-[11px]"><Paperclip className="h-3 w-3" /> {card.attachments.length}</span>}
      {card.description && <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#091e420f] text-[#626f86] text-[11px]">☰</span>}
      {card.isArchived && <span className="px-1.5 py-0.5 rounded bg-[#ffebe6] text-[#ae2a19] text-[11px] font-medium">Arsip</span>}
    </div>
  );
}

export function ListColumn({ list, index, boardId, labels, boardMembers, onCardClick, onListsChange }: any) {
  const router = useRouter();
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(list.title);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addingCard, setAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState("");

  async function handleTitleSubmit() {
    if (!title.trim() || title === list.title) { setEditingTitle(false); return; }
    setEditingTitle(false);
    onListsChange((prev: any) => prev.map((l: any) => l.id === list.id ? { ...l, title } : l));
    await updateListTitle(list.id, boardId, title.trim());
    router.refresh();
  }

  async function handleAddCard(e: React.FormEvent) {
    e.preventDefault();
    if (!newCardTitle.trim()) return;
    const temp = { id: `temp-${Date.now()}`, listId: list.id, title: newCardTitle.trim(), description: null, position: 999999, dueDate: null, isCompleted: false, coverColor: null, isArchived: false, labels: [], checklists: [], comments: [], members: [], attachments: [] };
    onListsChange((prev: any) => prev.map((l: any) => l.id === list.id ? { ...l, cards: [...l.cards, temp] } : l));
    setNewCardTitle("");
    await createCard(list.id, boardId, temp.title);
    router.refresh();
  }

  if (list.isArchived) {
    return (
      <Draggable draggableId={list.id} index={index}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.draggableProps}
            className={`shrink-0 w-[272px] bg-[#f1f2f4]/60 rounded-xl border-2 border-dashed border-black/10 flex flex-col p-3 gap-2 ${snapshot.isDragging ? "rotate-1 shadow-xl" : ""}`}
          >
            <div {...provided.dragHandleProps} className="flex items-center justify-between">
              <span className="font-semibold text-sm text-[#626f86] line-through">{list.title}</span>
              <span className="text-[11px] bg-[#ffebe6] text-[#ae2a19] px-1.5 py-0.5 rounded-full font-medium">Arsip</span>
            </div>
            <p className="text-xs text-[#8A8A8A]">{list.cards.length} kartu diarsipkan</p>
            <div className="flex gap-1.5">
              <Button size="sm" variant="secondary" className="h-7 text-xs flex-1 rounded-full" onClick={async () => { await archiveList(list.id, boardId, false); router.refresh(); }}><Archive className="h-3 w-3 mr-1" /> Buka arsip</Button>
              <button onClick={async () => { if (!confirm("Hapus daftar permanen?")) return; await deleteList(list.id, boardId); router.refresh(); }} className="h-7 w-7 grid place-items-center rounded-full hover:bg-red-50 text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        )}
      </Draggable>
    );
  }

  return (
    <Draggable draggableId={list.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`shrink-0 w-[272px] bg-[#f1f2f4] rounded-xl shadow-sm flex flex-col max-h-[calc(100vh-140px)] ${snapshot.isDragging ? "rotate-1 shadow-xl" : ""}`}
        >
          <div {...provided.dragHandleProps} className="flex items-center justify-between px-3 py-2 shrink-0">
            {editingTitle ? (
              <form onSubmit={(e) => { e.preventDefault(); handleTitleSubmit(); }} className="flex-1">
                <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus onBlur={handleTitleSubmit} className="h-7 text-sm font-semibold bg-white" />
              </form>
            ) : (
              <button onClick={() => setEditingTitle(true)} className="font-semibold text-sm text-[#172b4d] text-left flex-1 truncate px-1 py-1 rounded hover:bg-black/5">
                {list.title}
              </button>
            )}
            <span className="text-xs text-[#626f86] font-mono ml-1">{list.cards.length}</span>
            <div className="relative">
              <button onClick={() => setMenuOpen(!menuOpen)} className="p-1 rounded hover:bg-black/10 ml-1"><MoreHorizontal className="h-4 w-4 text-[#626f86]" /></button>
              {menuOpen && (
                <div className="absolute right-0 top-8 w-60 bg-white rounded-xl shadow-xl border z-20 py-2">
                  <div className="px-3 py-2 font-medium text-sm text-[#172b4d] flex justify-between items-center">Aksi daftar <button onClick={() => setMenuOpen(false)} className="h-6 w-6 grid place-items-center rounded-full hover:bg-black/5"><X className="h-4 w-4" /></button></div>
                  <button onClick={async () => { setMenuOpen(false); await copyList(list.id, boardId); router.refresh(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-[#f1f2f4] flex gap-2 items-center"><Copy className="h-4 w-4" /> Salin daftar</button>
                  <button onClick={async () => { setMenuOpen(false); await archiveList(list.id, boardId, true); router.refresh(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-[#f1f2f4] flex gap-2 items-center"><Archive className="h-4 w-4" /> Arsipkan daftar</button>
                  <div className="border-t my-1" />
                  <button onClick={async () => { if (!confirm("Hapus daftar permanen? Semua kartu akan hilang.")) return; setMenuOpen(false); await deleteList(list.id, boardId); router.refresh(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-red-50 text-red-600 flex gap-2 items-center"><Trash2 className="h-4 w-4" /> Hapus daftar</button>
                </div>
              )}
            </div>
          </div>

          <Droppable droppableId={list.id} type="CARD">
            {(dropProvided, dropSnapshot) => (
              <div
                ref={dropProvided.innerRef}
                {...dropProvided.droppableProps}
                className={`flex-1 overflow-y-auto trello-scrollbar px-2 pb-1 space-y-2 min-h-[8px] ${dropSnapshot.isDraggingOver ? "bg-[#e9f2ff] rounded-lg" : ""}`}
              >
                {list.cards.map((card: any, idx: number) => (
                  <Draggable key={card.id} draggableId={card.id} index={idx}>
                    {(cardProvided, cardSnapshot) => (
                      <div
                        ref={cardProvided.innerRef}
                        {...cardProvided.draggableProps}
                        {...cardProvided.dragHandleProps}
                        onClick={() => !String(card.id).startsWith("temp-") && onCardClick(card)}
                        className={`bg-white rounded-lg shadow-[0_1px_1px_rgba(9,30,66,.13)] p-2.5 cursor-pointer hover:outline hover:outline-2 hover:outline-[#0c66e4] group ${cardSnapshot.isDragging ? "rotate-2 shadow-xl" : ""} ${card.isArchived ? "opacity-60" : ""}`}
                      >
                        {card.coverColor && <div className="h-8 rounded-md -mx-2.5 -mt-2.5 mb-2" style={{ background: card.coverColor }} />}
                        {card.labels?.length > 0 && (
                          <div className="flex gap-1 flex-wrap mb-1.5">
                            {card.labels.map((lb: any) => (
                              <span key={lb.id} className="h-2 w-10 rounded-full" style={{ background: lb.color }} title={lb.name ?? lb.color} />
                            ))}
                          </div>
                        )}
                        <p className="text-sm text-[#172b4d] leading-5 whitespace-pre-wrap break-words">{card.title}</p>
                        <CardBadges card={card} onToggleComplete={async () => { await toggleCardComplete(card.id, boardId, !card.isCompleted); router.refresh(); }} />
                        {card.members?.length > 0 && (
                          <div className="flex -space-x-1 mt-2 justify-end">
                            {card.members.slice(0, 4).map((m: any) => (
                              <img key={m.id} src={m.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${m.name ?? m.email}`} alt={m.name ?? m.email} title={m.name ?? m.email} className="h-6 w-6 rounded-full border-2 border-white object-cover bg-white" />
                            ))}
                            {card.members.length > 4 && <span className="h-6 w-6 rounded-full bg-[#091e420f] border-2 border-white grid place-items-center text-[10px] font-medium">+{card.members.length - 4}</span>}
                          </div>
                        )}
                      </div>
                    )}
                  </Draggable>
                ))}
                {dropProvided.placeholder}
                {list.cards.length === 0 && <p className="text-xs text-[#8A8A8A] text-center py-4">Belum ada kartu</p>}
              </div>
            )}
          </Droppable>

          <div className="p-2 shrink-0">
            {addingCard ? (
              <form onSubmit={handleAddCard} className="space-y-2">
                <Textarea placeholder="Judul kartu..." value={newCardTitle} onChange={(e) => setNewCardTitle(e.target.value)} autoFocus rows={2} className="bg-white text-sm" />
                <div className="flex gap-1.5">
                  <Button type="submit" size="sm" className="rounded-full bg-[#0A0A0A] text-white">Tambah kartu</Button>
                  <button type="button" onClick={() => setAddingCard(false)} className="h-8 w-8 grid place-items-center rounded-full hover:bg-black/10"><X className="h-4 w-4" /></button>
                </div>
              </form>
            ) : (
              <button onClick={() => setAddingCard(true)} className="w-full text-left px-2 py-1.5 rounded-lg text-sm text-[#44546f] hover:bg-[#091e4224] flex items-center gap-2">
                <span className="text-lg leading-none">+</span> Tambah kartu
              </button>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
}
