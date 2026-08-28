"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X, Tag, CheckSquare, Calendar, Palette, Copy, Trash2, MessageCircle, AlignLeft, Clock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updateCard, deleteCard, copyCard } from "@/lib/actions/cards";
import { createLabel, toggleCardLabel, createChecklist, addChecklistItem, toggleChecklistItem, deleteChecklistItem, deleteChecklist, addComment } from "@/lib/actions/card-extras";

const LABEL_COLORS = ["#61bd4f", "#f2d600", "#ff9f1a", "#eb5a46", "#c377e0", "#0079bf", "#00b8d9", "#51e898", "#ff78cb", "#344563"];
const COVERS = ["", "#61bd4f", "#f2d600", "#ff9f1a", "#eb5a46", "#c377e0", "#0079bf", "#00b8d9", "#51e898", "#344563"];

export function CardModal({ card, boardId, labels, activities, onClose, onUpdate }: {
  card: any; boardId: string; labels: any[]; activities: any[]; onClose: () => void; onUpdate: (d: any) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // local editable
  const [title, setTitle] = useState(card.title);
  const [editingTitle, setEditingTitle] = useState(false);
  const [desc, setDesc] = useState(card.description ?? "");
  const [editingDesc, setEditingDesc] = useState(false);
  const [dueDate, setDueDate] = useState(card.dueDate ? new Date(card.dueDate).toISOString().slice(0, 10) : "");
  const [commentText, setCommentText] = useState("");

  // side panels
  const [showLabels, setShowLabels] = useState(false);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]);
  const [showChecklist, setShowChecklist] = useState(false);
  const [checklistTitle, setChecklistTitle] = useState("");
  const [showCover, setShowCover] = useState(false);
  const [showDates, setShowDates] = useState(false);
  const [addingChecklistItemFor, setAddingChecklistItemFor] = useState<string | null>(null);
  const [newItemTitle, setNewItemTitle] = useState("");

  async function saveTitle() {
    if (!title.trim() || title === card.title) { setEditingTitle(false); return; }
    onUpdate({ title: title.trim() });
    setEditingTitle(false);
    startTransition(async () => { await updateCard(card.id, boardId, { title: title.trim() }); router.refresh(); });
  }
  async function saveDesc() {
    onUpdate({ description: desc || null });
    setEditingDesc(false);
    startTransition(async () => { await updateCard(card.id, boardId, { description: desc || null }); router.refresh(); });
  }
  async function saveDueDate() {
    const d = dueDate ? new Date(dueDate) : null;
    onUpdate({ dueDate: d });
    startTransition(async () => { await updateCard(card.id, boardId, { dueDate: d as any }); router.refresh(); });
  }

  const totalItems = card.checklists?.reduce((s: number, ch: any) => s + ch.items.length, 0) ?? 0;
  const doneItems = card.checklists?.reduce((s: number, ch: any) => s + ch.items.filter((it: any) => it.isCompleted).length, 0) ?? 0;
  const progress = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto p-4 md:p-8">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#f1f2f4] rounded-xl w-full max-w-[768px] shadow-2xl overflow-hidden z-10 my-8">
        {/* cover */}
        {card.coverColor && <div className="h-20 w-full" style={{ background: card.coverColor }} />}
        <button onClick={onClose} className="absolute right-3 top-3 p-1.5 rounded-full bg-black/10 hover:bg-black/20 text-[#172b4d] z-20">
          <X className="h-5 w-5" />
        </button>

        {/* header title */}
        <div className="px-6 pt-6 pb-2">
          <div className="flex gap-3">
            <span className="mt-1 text-[#172b4d]"><AlignLeft className="h-5 w-5" /></span>
            <div className="flex-1">
              {editingTitle ? (
                <form onSubmit={(e) => { e.preventDefault(); saveTitle(); }} className="space-y-2">
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus className="bg-white font-semibold text-lg" />
                  <div className="flex gap-2">
                    <Button size="sm" type="submit">Save</Button>
                    <Button size="sm" variant="ghost" type="button" onClick={() => { setTitle(card.title); setEditingTitle(false); }}>Cancel</Button>
                  </div>
                </form>
              ) : (
                <h2 onClick={() => setEditingTitle(true)} className="text-xl font-bold text-[#172b4d] cursor-pointer hover:bg-black/5 rounded px-1 -mx-1">
                  {card.title}
                </h2>
              )}
              <p className="text-sm text-[#44546f] mt-1">in list <span className="underline">{card.listId?.slice(0, 8) ?? "List"}</span></p>

              <div className="flex flex-wrap gap-4 mt-4">
                {card.labels?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-[#44546f] mb-1">Labels</p>
                    <div className="flex gap-1.5 flex-wrap">
                      {card.labels.map((lb: any) => (
                        <span key={lb.id} className="px-3 py-1 rounded text-xs font-bold text-white" style={{ background: lb.color }}>{lb.name || " "}</span>
                      ))}
                      <button onClick={() => setShowLabels(!showLabels)} className="h-8 w-8 rounded bg-[#091e420f] hover:bg-[#091e4224] flex items-center justify-center"><Plus className="h-4 w-4" /></button>
                    </div>
                  </div>
                )}
                {card.dueDate && (
                  <div>
                    <p className="text-xs font-semibold text-[#44546f] mb-1">Due date</p>
                    <label className="flex items-center gap-2 bg-white border rounded px-2 py-1.5 text-sm">
                      <input type="checkbox" checked={!!card.isCompleted} onChange={(e) => {
                        onUpdate({ isCompleted: e.target.checked });
                        startTransition(async () => { await updateCard(card.id, boardId, { isCompleted: e.target.checked }); router.refresh(); });
                      }} />
                      <Clock className="h-4 w-4" />
                      {new Date(card.dueDate).toLocaleDateString("id-ID", { month: "short", day: "numeric", year: "numeric" })}
                      {card.isCompleted && <span className="bg-[#1f845a] text-white text-xs px-1.5 py-0.5 rounded">Complete</span>}
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-6 px-6 pb-6">
          {/* main */}
          <div className="flex-1 space-y-6 min-w-0">
            {/* description */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <AlignLeft className="h-5 w-5 text-[#44546f]" />
                <h3 className="font-semibold text-[#172b4d]">Description</h3>
                {!editingDesc && <Button size="sm" variant="secondary" className="h-7 text-xs" onClick={() => setEditingDesc(true)}>{card.description ? "Edit" : "Add description"}</Button>}
              </div>
              {editingDesc ? (
                <div className="ml-8 space-y-2">
                  <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Add a more detailed description..." rows={3} className="bg-white" autoFocus />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveDesc}>Save</Button>
                    <Button size="sm" variant="ghost" onClick={() => { setDesc(card.description ?? ""); setEditingDesc(false); }}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <div onClick={() => setEditingDesc(true)} className={`ml-8 rounded-lg p-3 text-sm cursor-pointer ${card.description ? "bg-white border text-[#172b4d] whitespace-pre-wrap" : "bg-[#091e420f] hover:bg-[#091e4224] text-[#172b4d]"}`}>
                  {card.description || "Add a more detailed description..."}
                </div>
              )}
            </div>

            {/* checklists */}
            {card.checklists?.map((ch: any) => {
              const chDone = ch.items.filter((it: any) => it.isCompleted).length;
              const chTotal = ch.items.length;
              const chPct = chTotal ? Math.round((chDone / chTotal) * 100) : 0;
              return (
                <div key={ch.id} className="space-y-2">
                  <div className="flex items-center gap-3">
                    <CheckSquare className="h-5 w-5 text-[#44546f]" />
                    <h3 className="font-semibold text-[#172b4d] flex-1">{ch.title}</h3>
                    <button onClick={async () => { await deleteChecklist(ch.id, boardId); router.refresh(); onClose(); }} className="text-xs bg-[#091e420f] hover:bg-[#091e4224] px-2 py-1 rounded">Delete</button>
                  </div>
                  <div className="ml-8 flex items-center gap-2">
                    <span className="text-xs text-[#44546f] w-8">{chPct}%</span>
                    <div className="flex-1 h-2 bg-[#091e420f] rounded-full overflow-hidden"><div className="h-full bg-[#1f845a] transition-all" style={{ width: `${chPct}%` }} /></div>
                  </div>
                  <div className="ml-8 space-y-1">
                    {ch.items.map((it: any) => (
                      <label key={it.id} className="flex items-center gap-2 bg-white rounded-lg px-2 py-1.5 border hover:bg-[#f1f2f4] group">
                        <input type="checkbox" checked={it.isCompleted} onChange={async (e) => {
                          await toggleChecklistItem(it.id, boardId, e.target.checked); router.refresh();
                        }} />
                        <span className={`flex-1 text-sm ${it.isCompleted ? "line-through text-[#626f86]" : "text-[#172b4d]"}`}>{it.title}</span>
                        <button onClick={async () => { await deleteChecklistItem(it.id, boardId); router.refresh(); }} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-black/10 rounded"><X className="h-3 w-3" /></button>
                      </label>
                    ))}
                    {addingChecklistItemFor === ch.id ? (
                      <form onSubmit={async (e) => { e.preventDefault(); if (!newItemTitle.trim()) return; await addChecklistItem(ch.id, boardId, newItemTitle.trim()); setNewItemTitle(""); setAddingChecklistItemFor(null); router.refresh(); }} className="space-y-2">
                        <Input value={newItemTitle} onChange={(e) => setNewItemTitle(e.target.value)} placeholder="Add an item" autoFocus className="bg-white" />
                        <div className="flex gap-2"><Button size="sm" type="submit">Add</Button><Button size="sm" variant="ghost" type="button" onClick={() => setAddingChecklistItemFor(null)}>Cancel</Button></div>
                      </form>
                    ) : (
                      <Button variant="secondary" size="sm" className="mt-1" onClick={() => setAddingChecklistItemFor(ch.id)}>Add an item</Button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* activity / comments */}
            <div>
              <div className="flex items-center gap-3 mb-3">
                <MessageCircle className="h-5 w-5 text-[#44546f]" />
                <h3 className="font-semibold text-[#172b4d]">Activity</h3>
              </div>
              <div className="ml-8 space-y-3">
                <form onSubmit={async (e) => {
                  e.preventDefault(); if (!commentText.trim()) return;
                  const t = commentText; setCommentText("");
                  await addComment(card.id, boardId, t); router.refresh();
                }} className="flex gap-2">
                  <div className="h-8 w-8 rounded-full bg-[#dfe1e6] shrink-0" />
                  <div className="flex-1">
                    <Textarea value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a comment..." rows={2} className="bg-white" />
                    <Button size="sm" type="submit" disabled={!commentText.trim()} className="mt-2">Save</Button>
                  </div>
                </form>
                <div className="space-y-3">
                  {card.comments?.map((cm: any) => (
                    <div key={cm.id} className="flex gap-2">
                      <img src={cm.user?.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${cm.user?.name ?? "U"}`} alt="" className="h-8 w-8 rounded-full bg-white object-cover shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-[#172b4d]">{cm.user?.name ?? "User"} <span className="font-normal text-xs text-[#626f86]">{new Date(cm.createdAt).toLocaleString("id-ID")}</span></p>
                        <div className="bg-white rounded-lg border px-3 py-2 text-sm mt-1 whitespace-pre-wrap">{cm.text}</div>
                      </div>
                    </div>
                  ))}
                  {activities.slice(0, 6).map((a: any) => (
                    <div key={a.id} className="flex gap-2 text-sm text-[#44546f]">
                      <div className="h-8 w-8 rounded-full bg-[#091e420f] shrink-0" />
                      <span>{a.details} — <span className="text-xs">{new Date(a.createdAt).toLocaleString("id-ID")}</span></span>
                    </div>
                  ))}
                  {(!card.comments || card.comments.length === 0) && activities.length === 0 && <p className="text-sm text-[#626f86]">No activity yet</p>}
                </div>
              </div>
            </div>
          </div>

          {/* sidebar actions - Trello style */}
          <div className="w-full md:w-[168px] shrink-0 space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#44546f] mb-2">Add to card</p>
              <div className="space-y-1.5">
                <button onClick={() => setShowLabels(!showLabels)} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><Tag className="h-4 w-4" /> Labels</button>
                {showLabels && (
                  <div className="bg-white rounded-lg border shadow-lg p-3 space-y-2">
                    <p className="text-xs font-semibold">Labels</p>
                    {labels.map((lb: any) => {
                      const active = card.labels?.some((cl: any) => cl.id === lb.id);
                      return (
                        <label key={lb.id} className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={!!active} onChange={async () => { await toggleCardLabel(card.id, lb.id, boardId); router.refresh(); }} />
                          <span className="flex-1 h-8 rounded px-2 flex items-center text-xs font-bold text-white" style={{ background: lb.color }}>{lb.name || lb.color}</span>
                        </label>
                      );
                    })}
                    <div className="border-t pt-2 space-y-2">
                      <Input placeholder="Label name" value={newLabelName} onChange={(e) => setNewLabelName(e.target.value)} className="h-8 text-sm" />
                      <div className="flex gap-1 flex-wrap">
                        {LABEL_COLORS.map((c) => (
                          <button key={c} onClick={() => setNewLabelColor(c)} className={`h-6 w-6 rounded-full ring-2 ${newLabelColor === c ? "ring-[#0c66e4]" : "ring-transparent"}`} style={{ background: c }} />
                        ))}
                      </div>
                      <Button size="sm" className="w-full h-7" onClick={async () => {
                        await createLabel(boardId, newLabelName || "", newLabelColor); setNewLabelName(""); router.refresh();
                      }}>Create label</Button>
                    </div>
                  </div>
                )}

                <button onClick={() => setShowChecklist(!showChecklist)} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><CheckSquare className="h-4 w-4" /> Checklist</button>
                {showChecklist && (
                  <form onSubmit={async (e) => { e.preventDefault(); if (!checklistTitle.trim()) return; await createChecklist(card.id, boardId, checklistTitle.trim()); setChecklistTitle(""); setShowChecklist(false); router.refresh(); }} className="bg-white rounded-lg border shadow p-3 space-y-2">
                    <Input placeholder="Checklist title" value={checklistTitle} onChange={(e) => setChecklistTitle(e.target.value)} autoFocus />
                    <Button size="sm" type="submit" className="w-full">Add checklist</Button>
                  </form>
                )}

                <button onClick={() => setShowDates(!showDates)} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><Calendar className="h-4 w-4" /> Dates</button>
                {showDates && (
                  <div className="bg-white rounded-lg border shadow p-3 space-y-2">
                    <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!card.isCompleted} onChange={(e) => onUpdate({ isCompleted: e.target.checked })} /> Mark complete</label>
                    <Button size="sm" className="w-full" onClick={saveDueDate}>Save</Button>
                  </div>
                )}

                <button onClick={() => setShowCover(!showCover)} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><Palette className="h-4 w-4" /> Cover</button>
                {showCover && (
                  <div className="bg-white rounded-lg border shadow p-3 space-y-2">
                    <p className="text-xs font-semibold">Cover color</p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {COVERS.map((c) => (
                        <button key={c || "none"} onClick={async () => { onUpdate({ coverColor: c || null }); await updateCard(card.id, boardId, { coverColor: c || null }); router.refresh(); }} className={`h-8 rounded-md border ${card.coverColor === c ? "ring-2 ring-[#0c66e4]" : ""}`} style={{ background: c || "#f1f2f4" }} title={c || "No cover"} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#44546f] mb-2">Actions</p>
              <div className="space-y-1.5">
                <button onClick={async () => { await copyCard(card.id, boardId); router.refresh(); onClose(); }} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><Copy className="h-4 w-4" /> Copy</button>
                <button onClick={async () => { if (!confirm("Delete card?")) return; await deleteCard(card.id, boardId); router.refresh(); onClose(); }} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-red-100 rounded-md px-3 py-1.5 text-sm text-red-600"><Trash2 className="h-4 w-4" /> Delete</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
