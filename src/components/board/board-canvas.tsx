"use client";
import { useState, useMemo, useOptimistic, useTransition } from "react";
import { DragDropContext, Droppable, type DropResult } from "@hello-pangea/dnd";
import { useRouter } from "next/navigation";
import { ListColumn } from "./list-column";
import { CardModal } from "./card-modal";
import { createList, reorderLists } from "@/lib/actions/lists";
import { moveCard } from "@/lib/actions/cards";
import { useBoardStore } from "@/store/board-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, X, Filter as FilterIcon } from "lucide-react";
import { updateBoardTitle, deleteBoard } from "@/lib/actions/boards";

type Props = {
  board: { id: string; title: string; imageFullUrl: string | null; imageThumbUrl: string | null };
  lists: any[];
  labels: any[];
  activities: any[];
};

export function BoardCanvas({ board, lists: initialLists, labels, activities }: Props) {
  const router = useRouter();
  const [lists, setLists] = useState(initialLists);
  const [isPending, startTransition] = useTransition();
  const { filterKeyword, filterLabels, clearFilters } = useBoardStore();
  const [addingList, setAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [editingBoardTitle, setEditingBoardTitle] = useState(false);
  const [boardTitle, setBoardTitle] = useState(board.title);
  const [selectedCard, setSelectedCard] = useState<any | null>(null);

  // filter cards
  const filteredLists = useMemo(() => {
    if (!filterKeyword && filterLabels.length === 0) return lists;
    const kw = filterKeyword.toLowerCase();
    return lists.map((list: any) => ({
      ...list,
      cards: list.cards.filter((c: any) => {
        const matchKw = !kw || c.title.toLowerCase().includes(kw) || (c.description ?? "").toLowerCase().includes(kw);
        const matchLabel = filterLabels.length === 0 || c.labels?.some((lb: any) => filterLabels.includes(lb.id));
        return matchKw && matchLabel;
      }),
    }));
  }, [lists, filterKeyword, filterLabels]);

  function onDragEnd(result: DropResult) {
    const { destination, source, type } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    // reorder lists
    if (type === "LIST") {
      const reordered = Array.from(lists);
      const [moved] = reordered.splice(source.index, 1);
      reordered.splice(destination.index, 0, moved);
      setLists(reordered);
      startTransition(async () => {
        await reorderLists(board.id, reordered.map((l: any) => l.id));
        router.refresh();
      });
      return;
    }

    // move card
    const sourceListId = source.droppableId;
    const destListId = destination.droppableId;
    const cardId = result.draggableId;

    // optimistic
    const newLists = lists.map((l: any) => ({ ...l, cards: [...l.cards] }));
    const sourceList = newLists.find((l: any) => l.id === sourceListId);
    const destList = newLists.find((l: any) => l.id === destListId);
    if (!sourceList || !destList) return;
    const [movedCard] = sourceList.cards.splice(source.index, 1);
    // if same list, destList is same object; already removed, insert at dest
    if (sourceListId === destListId) {
      sourceList.cards.splice(destination.index, 0, movedCard);
    } else {
      destList.cards.splice(destination.index, 0, { ...movedCard, listId: destListId });
    }
    // fix listId for moved card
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
    const tempId = `temp-${Date.now()}`;
    const optimistic = { id: tempId, boardId: board.id, title: newListTitle.trim(), position: 999999, cards: [] };
    setLists((prev: any) => [...prev, optimistic]);
    setNewListTitle("");
    setAddingList(false);
    await createList(board.id, optimistic.title);
    router.refresh();
  }

  const bgStyle = board.imageFullUrl
    ? { backgroundImage: `url(${board.imageFullUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
    : { background: "#0079bf" };

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-48px)]" style={bgStyle}>
      {/* Board header - Trello style translucent */}
      <div className="h-14 shrink-0 flex items-center gap-2 px-3 bg-black/20 backdrop-blur-sm text-white">
        {editingBoardTitle ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await updateBoardTitle(board.id, boardTitle);
              setEditingBoardTitle(false);
              router.refresh();
            }}
            className="flex gap-1"
          >
            <Input value={boardTitle} onChange={(e) => setBoardTitle(e.target.value)} className="h-8 text-[#172b4d] w-[220px]" autoFocus />
            <Button size="sm" type="submit" className="h-8">Save</Button>
            <Button size="sm" type="button" variant="ghost" className="h-8 bg-white/20 hover:bg-white/30 text-white" onClick={() => setEditingBoardTitle(false)}>Cancel</Button>
          </form>
        ) : (
          <button onClick={() => setEditingBoardTitle(true)} className="px-3 py-1.5 rounded-md bg-white/20 hover:bg-white/30 font-bold text-sm">
            {board.title}
          </button>
        )}

        <div className="flex-1" />

        {/* Filter badges */}
        {(filterKeyword || filterLabels.length > 0) && (
          <div className="hidden md:flex items-center gap-2 text-xs">
            <FilterIcon className="h-4 w-4" />
            <span>Filtered</span>
            <button onClick={clearFilters} className="px-2 py-1 rounded bg-white text-[#172b4d] text-xs">Clear</button>
          </div>
        )}

        <button
          onClick={async () => {
            if (!confirm(`Delete board "${board.title}"?`)) return;
            await deleteBoard(board.id);
            router.push("/boards");
          }}
          className="p-2 rounded-md bg-white/20 hover:bg-white/30"
          title="Delete board"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Filter bar for labels */}
      {labels.length > 0 && (
        <div className="px-3 py-2 flex gap-1.5 flex-wrap bg-black/10 backdrop-blur-sm">
          {labels.map((lb: any) => {
            const active = filterLabels.includes(lb.id);
            return (
              <button
                key={lb.id}
                onClick={() => useBoardStore.getState().toggleLabel(lb.id)}
                className={`h-6 px-2.5 rounded-full text-xs font-medium border ${active ? "bg-white text-[#172b4d] border-white" : "bg-white/20 text-white border-white/30 hover:bg-white/30"}`}
                style={active ? { background: lb.color, color: "#fff", borderColor: lb.color } : {}}
              >
                {lb.name || lb.color}
              </button>
            );
          })}
          {(filterKeyword || filterLabels.length > 0) && (
            <button onClick={clearFilters} className="h-6 px-2.5 rounded-full text-xs bg-white text-[#172b4d]">Clear filter</button>
          )}
        </div>
      )}

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="board" type="LIST" direction="horizontal">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="flex gap-3 p-3 overflow-x-auto trello-scrollbar flex-1 items-start"
            >
              {filteredLists.map((list: any, index: number) => (
                <ListColumn
                  key={list.id}
                  list={list}
                  index={index}
                  boardId={board.id}
                  labels={labels}
                  onCardClick={setSelectedCard}
                  onListsChange={setLists}
                />
              ))}
              {provided.placeholder}

              {/* Add another list - Trello inline */}
              <div className="shrink-0 w-[272px]">
                {addingList ? (
                  <form onSubmit={handleAddList} className="bg-[#f1f2f4] rounded-xl p-2 shadow-sm">
                    <Input
                      placeholder="Enter list title..."
                      value={newListTitle}
                      onChange={(e) => setNewListTitle(e.target.value)}
                      autoFocus
                      className="bg-white"
                      required
                    />
                    <div className="flex gap-1 mt-2">
                      <Button type="submit" size="sm">Add list</Button>
                      <button type="button" onClick={() => setAddingList(false)} className="p-1.5 rounded hover:bg-black/10"><X className="h-4 w-4" /></button>
                    </div>
                  </form>
                ) : (
                  <button
                    onClick={() => setAddingList(true)}
                    className="w-full h-11 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm font-medium text-left px-3 backdrop-blur-sm"
                  >
                    + Add another list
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
          onClose={() => setSelectedCard(null)}
          onUpdate={(updated) => {
            setLists((prev: any) => prev.map((l: any) => ({ ...l, cards: l.cards.map((c: any) => (c.id === updated.id ? { ...c, ...updated } : c)) })));
            setSelectedCard((prev: any) => (prev ? { ...prev, ...updated } : null));
          }}
        />
      )}
    </div>
  );
}
