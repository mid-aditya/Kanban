"use client";
import { useState } from "react";
import { Draggable, Droppable } from "@hello-pangea/dnd";
import { useRouter } from "next/navigation";
import { MoreHorizontal, X, Copy, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createCard } from "@/lib/actions/cards";
import { updateListTitle, deleteList, copyList } from "@/lib/actions/lists";

function CardBadges({ card }: { card: any }) {
  const total = card.checklists?.reduce((s: number, ch: any) => s + ch.items.length, 0) ?? 0;
  const done = card.checklists?.reduce((s: number, ch: any) => s + ch.items.filter((it: any) => it.isCompleted).length, 0) ?? 0;
  return (
    <div className="flex gap-2 text-xs text-[#626f86] mt-1 flex-wrap">
      {card.dueDate && (
        <span className={`px-1.5 py-0.5 rounded text-xs ${card.isCompleted ? "bg-[#1f845a] text-white" : "bg-[#f1f2f4]"}`}>
          {new Date(card.dueDate).toLocaleDateString("id-ID", { month: "short", day: "numeric" })}
        </span>
      )}
      {total > 0 && <span className={done === total && total > 0 ? "bg-[#1f845a] text-white px-1.5 py-0.5 rounded" : ""}>{done}/{total}</span>}
      {card.comments?.length > 0 && <span>💬 {card.comments.length}</span>}
      {card.description && <span>☰</span>}
    </div>
  );
}

export function ListColumn({ list, index, boardId, labels, onCardClick, onListsChange }: any) {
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
    const temp = { id: `temp-${Date.now()}`, listId: list.id, title: newCardTitle.trim(), description: null, position: 999999, dueDate: null, isCompleted: false, coverColor: null, labels: [], checklists: [], comments: [] };
    onListsChange((prev: any) => prev.map((l: any) => l.id === list.id ? { ...l, cards: [...l.cards, temp] } : l));
    setNewCardTitle("");
    await createCard(list.id, boardId, temp.title);
    router.refresh();
  }

  return (
    <Draggable draggableId={list.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`shrink-0 w-[272px] bg-[#f1f2f4] rounded-xl shadow-sm flex flex-col max-h-[calc(100vh-140px)] ${snapshot.isDragging ? "rotate-1 shadow-xl" : ""}`}
        >
          {/* Header - drag handle */}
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
            <div className="relative">
              <button onClick={() => setMenuOpen(!menuOpen)} className="p-1 rounded hover:bg-black/10 ml-1"><MoreHorizontal className="h-4 w-4 text-[#626f86]" /></button>
              {menuOpen && (
                <div className="absolute right-0 top-8 w-56 bg-white rounded-lg shadow-lg border z-20 py-1">
                  <div className="px-3 py-2 font-semibold text-sm text-[#172b4d] flex justify-between">List actions <button onClick={() => setMenuOpen(false)}><X className="h-4 w-4" /></button></div>
                  <button onClick={async () => { setMenuOpen(false); await copyList(list.id, boardId); router.refresh(); }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-[#f1f2f4] flex gap-2"><Copy className="h-4 w-4" /> Copy list</button>
                  <button onClick={async () => { if (!confirm("Delete list?")) return; setMenuOpen(false); await deleteList(list.id, boardId); router.refresh(); }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-[#f1f2f4] text-red-600 flex gap-2"><Trash2 className="h-4 w-4" /> Delete list</button>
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
                        className={`bg-white rounded-lg shadow-[0_1px_1px_rgba(9,30,66,.13)] p-2.5 cursor-pointer hover:outline hover:outline-2 hover:outline-[#0c66e4] group ${cardSnapshot.isDragging ? "rotate-2 shadow-xl" : ""}`}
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
                        <CardBadges card={card} />
                      </div>
                    )}
                  </Draggable>
                ))}
                {dropProvided.placeholder}
              </div>
            )}
          </Droppable>

          <div className="p-2 shrink-0">
            {addingCard ? (
              <form onSubmit={handleAddCard} className="space-y-2">
                <Textarea placeholder="Enter a title for this card..." value={newCardTitle} onChange={(e) => setNewCardTitle(e.target.value)} autoFocus rows={2} className="bg-white text-sm" />
                <div className="flex gap-1">
                  <Button type="submit" size="sm">Add card</Button>
                  <button type="button" onClick={() => setAddingCard(false)} className="p-1.5 rounded hover:bg-black/10"><X className="h-4 w-4" /></button>
                </div>
              </form>
            ) : (
              <button onClick={() => setAddingCard(true)} className="w-full text-left px-2 py-1.5 rounded-lg text-sm text-[#44546f] hover:bg-[#091e4224] flex items-center gap-2">
                <span className="text-lg leading-none">+</span> Add a card
              </button>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
}
