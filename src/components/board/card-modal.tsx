"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X, Tag, CheckSquare, Calendar, Palette, Copy, Trash2, MessageCircle, AlignLeft, Clock, Plus, Users, Paperclip, Archive, ExternalLink, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updateCard, deleteCard, copyCard, archiveCard } from "@/lib/actions/cards";
import { createLabel, toggleCardLabel, createChecklist, addChecklistItem, toggleChecklistItem, deleteChecklistItem, deleteChecklist, addComment, toggleCardMember, addAttachment, deleteAttachment } from "@/lib/actions/card-extras";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const LABEL_COLORS = ["#61bd4f", "#f2d600", "#ff9f1a", "#eb5a46", "#c377e0", "#0079bf", "#00b8d9", "#51e898", "#ff78cb", "#344563"];
const COVERS = ["", "#61bd4f", "#f2d600", "#ff9f1a", "#eb5a46", "#c377e0", "#0079bf", "#00b8d9", "#51e898", "#344563"];

export function CardModal({ card, boardId, labels, activities, boardMembers, onCloseAction, onUpdateAction }: {
  card: any; boardId: string; labels: any[]; activities: any[]; boardMembers: any[]; onCloseAction: () => void; onUpdateAction: (d: any) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState(card.title);
  const [editingTitle, setEditingTitle] = useState(false);
  const [desc, setDesc] = useState(card.description ?? "");
  const [editingDesc, setEditingDesc] = useState(false);
  const [dueDate, setDueDate] = useState(card.dueDate ? new Date(card.dueDate).toISOString().slice(0, 10) : "");
  const [commentText, setCommentText] = useState("");

  const [showLabels, setShowLabels] = useState(false);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]);
  const [showChecklist, setShowChecklist] = useState(false);
  const [checklistTitle, setChecklistTitle] = useState("");
  const [showCover, setShowCover] = useState(false);
  const [showDates, setShowDates] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showAttachment, setShowAttachment] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [addingChecklistItemFor, setAddingChecklistItemFor] = useState<string | null>(null);
  const [newItemTitle, setNewItemTitle] = useState("");
  const [descTab, setDescTab] = useState<"write" | "preview">("write");
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  async function saveTitle() {
    if (!title.trim() || title === card.title) { setEditingTitle(false); return; }
    onUpdateAction({ title: title.trim() });
    setEditingTitle(false);
    startTransition(async () => { await updateCard(card.id, boardId, { title: title.trim() }); router.refresh(); });
  }
  async function saveDesc() {
    onUpdateAction({ description: desc || null });
    setEditingDesc(false);
    startTransition(async () => { await updateCard(card.id, boardId, { description: desc || null }); router.refresh(); });
  }
  async function saveDueDate() {
    const d = dueDate ? new Date(dueDate) : null;
    onUpdateAction({ dueDate: d });
    startTransition(async () => { await updateCard(card.id, boardId, { dueDate: d as any }); router.refresh(); });
  }

  const totalItems = card.checklists?.reduce((s: number, ch: any) => s + ch.items.length, 0) ?? 0;
  const doneItems = card.checklists?.reduce((s: number, ch: any) => s + ch.items.filter((it: any) => it.isCompleted).length, 0) ?? 0;
  const progress = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto p-4 md:p-8">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onCloseAction} />
      <div className="relative bg-[#f1f2f4] rounded-xl w-full max-w-[768px] shadow-2xl overflow-hidden z-10 my-8">
        {card.coverColor && <div className="h-20 w-full" style={{ background: card.coverColor }} />}
        {card.isArchived && <div className="bg-[#ffebe6] text-[#ae2a19] text-xs font-medium px-4 py-2 flex items-center gap-2"><Archive className="h-3.5 w-3.5" /> Kartu ini diarsipkan</div>}
        <button onClick={onCloseAction} className="absolute right-3 top-3 p-1.5 rounded-full bg-black/10 hover:bg-black/20 text-[#172b4d] z-20">
          <X className="h-5 w-5" />
        </button>

        <div className="px-6 pt-6 pb-2">
          <div className="flex gap-3">
            <span className="mt-1 text-[#172b4d]"><AlignLeft className="h-5 w-5" /></span>
            <div className="flex-1">
              {editingTitle ? (
                <form onSubmit={(e) => { e.preventDefault(); saveTitle(); }} className="space-y-2">
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus className="bg-white font-semibold text-lg" />
                  <div className="flex gap-2">
                    <Button size="sm" type="submit">Simpan</Button>
                    <Button size="sm" variant="ghost" type="button" onClick={() => { setTitle(card.title); setEditingTitle(false); }}>Batal</Button>
                  </div>
                </form>
              ) : (
                <h2 onClick={() => setEditingTitle(true)} className="text-xl font-bold text-[#172b4d] cursor-pointer hover:bg-black/5 rounded px-1 -mx-1">
                  {card.title}
                </h2>
              )}
              <p className="text-sm text-[#44546f] mt-1">in list <span className="underline">{String(card.listId).slice(0, 8)}</span>{card.isArchived ? " • Arsip" : ""}</p>

              <div className="flex flex-wrap gap-4 mt-4">
                {card.members?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-[#44546f] mb-1">Members</p>
                    <div className="flex -space-x-1">
                      {card.members.map((m: any) => (
                        <img key={m.id} src={m.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${m.name ?? m.email}`} alt={m.name ?? m.email} title={m.name ?? m.email} className="h-8 w-8 rounded-full border-2 border-white object-cover bg-white" />
                      ))}
                    </div>
                  </div>
                )}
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
                      <input type="checkbox" checked={!!card.isCompleted} onChange={async (e) => {
                        onUpdateAction({ isCompleted: e.target.checked });
                        startTransition(async () => { await updateCard(card.id, boardId, { isCompleted: e.target.checked }); router.refresh(); });
                      }} />
                      <Clock className="h-4 w-4" />
                      {new Date(card.dueDate).toLocaleDateString("id-ID", { month: "short", day: "numeric", year: "numeric" })}
                      {card.isCompleted && <span className="bg-[#1f845a] text-white text-xs px-1.5 py-0.5 rounded">Selesai</span>}
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-6 px-6 pb-6">
          <div className="flex-1 space-y-6 min-w-0">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <AlignLeft className="h-5 w-5 text-[#44546f]" />
                <h3 className="font-semibold text-[#172b4d]">Description</h3>
                {!editingDesc && <Button size="sm" variant="secondary" className="h-7 text-xs" onClick={() => setEditingDesc(true)}>{card.description ? "Edit" : "Tambah deskripsi"}</Button>}
              </div>
              {editingDesc ? (
                <div className="ml-8 space-y-2">
                  <div className="flex gap-1 p-1 bg-[#f1f2f4] rounded-full w-fit">
                    <button onClick={() => setDescTab("write")} className={`px-3 py-1 rounded-full text-xs font-medium ${descTab === "write" ? "bg-[#0A0A0A] text-white" : "text-[#626f86]"}`}>Write</button>
                    <button onClick={() => setDescTab("preview")} className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${descTab === "preview" ? "bg-[#0A0A0A] text-white" : "text-[#626f86]"}`}><Eye className="h-3 w-3" /> Preview</button>
                  </div>
                  {descTab === "write" ? (
                    <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Deskripsi — Markdown didukung ( **bold**, *italic*, - list, [link](url) )..." rows={5} className="bg-white font-mono text-sm" autoFocus />
                  ) : (
                    <div className="bg-white border rounded-lg p-3 min-h-[96px] prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-headings:my-2 text-[#172b4d]">
                      {desc.trim() ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{desc}</ReactMarkdown> : <span className="text-[#626f86] text-sm">Tidak ada preview — tulis sesuatu di tab Write</span>}
                    </div>
                  )}
                  <p className="text-[11px] text-[#626f86]">Markdown: **bold** *italic* `code` - list &gt; quote [link](url) | Pratinjau di tab Preview</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveDesc}>Simpan</Button>
                    <Button size="sm" variant="ghost" onClick={() => { setDesc(card.description ?? ""); setEditingDesc(false); setDescTab("write"); }}>Batal</Button>
                  </div>
                </div>
              ) : (
                <div onClick={() => setEditingDesc(true)} className={`ml-8 rounded-lg p-3 text-sm cursor-pointer ${card.description ? "bg-white border text-[#172b4d]" : "bg-[#091e420f] hover:bg-[#091e4224] text-[#172b4d]"}`}>
                  {card.description ? (
                    <div className="prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-headings:my-2 text-[#172b4d]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{card.description}</ReactMarkdown>
                    </div>
                  ) : "Tambah deskripsi lebih detail..."}
                </div>
              )}
            </div>

            {card.attachments?.length > 0 && (
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Paperclip className="h-5 w-5 text-[#44546f]" />
                  <h3 className="font-semibold text-[#172b4d]">Attachments</h3>
                  <span className="text-xs bg-[#091e420f] px-2 py-0.5 rounded-full">{card.attachments.length}</span>
                </div>
                <div className="ml-8 space-y-2">
                  {card.attachments.map((a: any) => (
                    <div key={a.id} className="flex items-center gap-2 bg-white border rounded-lg px-3 py-2 group">
                      <Paperclip className="h-4 w-4 text-[#626f86] shrink-0" />
                      <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex-1 text-sm text-[#0c66e4] hover:underline truncate flex items-center gap-1">
                        {a.name} <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                      <span className="text-xs text-[#626f86] hidden md:inline">{new Date(a.createdAt).toLocaleDateString("id-ID")}</span>
                      <button onClick={async () => { await deleteAttachment(a.id, boardId); router.refresh(); }} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-black/10 rounded"><X className="h-3 w-3" /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {card.checklists?.map((ch: any) => {
              const chDone = ch.items.filter((it: any) => it.isCompleted).length;
              const chTotal = ch.items.length;
              const chPct = chTotal ? Math.round((chDone / chTotal) * 100) : 0;
              return (
                <div key={ch.id} className="space-y-2">
                  <div className="flex items-center gap-3">
                    <CheckSquare className="h-5 w-5 text-[#44546f]" />
                    <h3 className="font-semibold text-[#172b4d] flex-1">{ch.title}</h3>
                    <button onClick={async () => { await deleteChecklist(ch.id, boardId); router.refresh(); }} className="text-xs bg-[#091e420f] hover:bg-[#091e4224] px-2 py-1 rounded">Hapus</button>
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
                        <Input value={newItemTitle} onChange={(e) => setNewItemTitle(e.target.value)} placeholder="Tambah item" autoFocus className="bg-white" />
                        <div className="flex gap-2"><Button size="sm" type="submit">Tambah</Button><Button size="sm" variant="ghost" type="button" onClick={() => setAddingChecklistItemFor(null)}>Batal</Button></div>
                      </form>
                    ) : (
                      <Button variant="secondary" size="sm" className="mt-1" onClick={() => setAddingChecklistItemFor(ch.id)}>Tambah item</Button>
                    )}
                  </div>
                </div>
              );
            })}

            <div>
              <div className="flex items-center gap-3 mb-3">
                <MessageCircle className="h-5 w-5 text-[#44546f]" />
                <h3 className="font-semibold text-[#172b4d]">Aktivitas</h3>
              </div>
              <div className="ml-8 space-y-3">
                <form onSubmit={async (e) => {
                  e.preventDefault(); if (!commentText.trim()) return;
                  const t = commentText; setCommentText("");
                  await addComment(card.id, boardId, t); router.refresh();
                }} className="flex gap-2">
                  <div className="h-8 w-8 rounded-full bg-[#dfe1e6] shrink-0" />
                  <div className="flex-1">
                    <Textarea value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Tulis komentar..." rows={2} className="bg-white" />
                    <Button size="sm" type="submit" disabled={!commentText.trim()} className="mt-2">Simpan</Button>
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
                  {activities.slice(0, 8).map((a: any) => (
                    <div key={a.id} className="flex gap-2 text-sm text-[#44546f]">
                      <div className="h-8 w-8 rounded-full bg-[#091e420f] shrink-0" />
                      <span>{a.details} — <span className="text-xs">{new Date(a.createdAt).toLocaleString("id-ID")}</span></span>
                    </div>
                  ))}
                  {(!card.comments || card.comments.length === 0) && activities.length === 0 && <p className="text-sm text-[#626f86]">Belum ada aktivitas</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="w-full md:w-[180px] shrink-0 space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#44546f] mb-2">Tambah ke kartu</p>
              <div className="space-y-1.5">
                <button onClick={() => setShowMembers(!showMembers)} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><Users className="h-4 w-4" /> Members</button>
                {showMembers && (
                  <div className="bg-white rounded-lg border shadow-lg p-3 space-y-2">
                    <p className="text-xs font-semibold">Papan members</p>
                    {boardMembers.length === 0 && <p className="text-xs text-[#626f86]">Belum ada member — undang dari menu papan</p>}
                    {boardMembers.map((m: any) => {
                      const active = card.members?.some((cm: any) => cm.id === m.id);
                      return (
                        <label key={m.id} className="flex items-center gap-2 cursor-pointer hover:bg-[#f1f2f4] rounded px-1 py-1">
                          <input type="checkbox" checked={!!active} onChange={async () => {
                            const isAdd = !active;
                            // optimistic
                            onUpdateAction({ members: isAdd ? [...(card.members ?? []), m] : (card.members ?? []).filter((x: any) => x.id !== m.id) });
                            await toggleCardMember(card.id, m.id, boardId); router.refresh();
                          }} />
                          <img src={m.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${m.name ?? m.email}`} alt="" className="h-6 w-6 rounded-full object-cover" />
                          <span className="text-xs flex-1 truncate">{m.name ?? m.email}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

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
                      <Input placeholder="Nama label" value={newLabelName} onChange={(e) => setNewLabelName(e.target.value)} className="h-8 text-sm" />
                      <div className="flex gap-1 flex-wrap">
                        {LABEL_COLORS.map((c) => (
                          <button key={c} onClick={() => setNewLabelColor(c)} className={`h-6 w-6 rounded-full ring-2 ${newLabelColor === c ? "ring-[#0c66e4]" : "ring-transparent"}`} style={{ background: c }} />
                        ))}
                      </div>
                      <Button size="sm" className="w-full h-7" onClick={async () => {
                        await createLabel(boardId, newLabelName || "", newLabelColor); setNewLabelName(""); router.refresh();
                      }}>Buat label</Button>
                    </div>
                  </div>
                )}

                <button onClick={() => setShowChecklist(!showChecklist)} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><CheckSquare className="h-4 w-4" /> Checklist</button>
                {showChecklist && (
                  <form onSubmit={async (e) => { e.preventDefault(); if (!checklistTitle.trim()) return; await createChecklist(card.id, boardId, checklistTitle.trim()); setChecklistTitle(""); setShowChecklist(false); router.refresh(); }} className="bg-white rounded-lg border shadow p-3 space-y-2">
                    <Input placeholder="Judul checklist" value={checklistTitle} onChange={(e) => setChecklistTitle(e.target.value)} autoFocus />
                    <Button size="sm" type="submit" className="w-full">Tambah checklist</Button>
                  </form>
                )}

                <button onClick={() => setShowDates(!showDates)} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><Calendar className="h-4 w-4" /> Dates</button>
                {showDates && (
                  <div className="bg-white rounded-lg border shadow p-3 space-y-2">
                    <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!card.isCompleted} onChange={(e) => onUpdateAction({ isCompleted: e.target.checked })} /> Tandai selesai</label>
                    <Button size="sm" className="w-full" onClick={saveDueDate}>Simpan</Button>
                  </div>
                )}

                <button onClick={() => setShowAttachment(!showAttachment)} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><Paperclip className="h-4 w-4" /> Attachment</button>
                {showAttachment && (
                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    if (uploading) return;
                    let url = attachmentUrl.trim();
                    let name = attachmentName.trim();
                    if (selectedFile) {
                      setUploading(true);
                      try {
                        const fd = new FormData(); fd.append("file", selectedFile);
                        const res = await fetch("/api/upload", { method: "POST", body: fd });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.error || "Upload gagal");
                        url = data.url; name = name || data.name;
                      } catch (err: any) { alert(err.message); setUploading(false); return; }
                      setUploading(false);
                    }
                    if (!url || !name) { alert("Pilih file atau isi URL & nama"); return; }
                    await addAttachment(card.id, boardId, url, name);
                    setAttachmentUrl(""); setAttachmentName(""); setSelectedFile(null); setShowAttachment(false); router.refresh();
                  }} className="bg-white rounded-lg border shadow p-3 space-y-2">
                    <label className="block text-xs font-medium text-[#44546f]">Upload file (max 10MB)</label>
                    <Input type="file" onChange={(e) => { const f = e.target.files?.[0] ?? null; setSelectedFile(f); if (f && !attachmentName) setAttachmentName(f.name); }} className="h-9 text-xs" />
                    {selectedFile && <p className="text-[11px] text-[#1f845a]">Siap upload: {selectedFile.name} ({(selectedFile.size/1024).toFixed(1)} KB)</p>}
                    <div className="flex items-center gap-2 py-1"><span className="flex-1 h-px bg-black/10" /><span className="text-[11px] text-[#8A8A8A]">atau link manual</span><span className="flex-1 h-px bg-black/10" /></div>
                    <Input placeholder="Nama file / judul" value={attachmentName} onChange={(e) => setAttachmentName(e.target.value)} className="h-8 text-sm" />
                    <Input placeholder="https://..." value={attachmentUrl} onChange={(e) => setAttachmentUrl(e.target.value)} className="h-8 text-sm" />
                    <Button size="sm" type="submit" className="w-full" disabled={uploading}>{uploading ? "Mengupload..." : selectedFile ? "Upload & tambah" : "Tambah lampiran"}</Button>
                  </form>
                )}

                <button onClick={() => setShowCover(!showCover)} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><Palette className="h-4 w-4" /> Cover</button>
                {showCover && (
                  <div className="bg-white rounded-lg border shadow p-3 space-y-2">
                    <p className="text-xs font-semibold">Warna cover</p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {COVERS.map((c) => (
                        <button key={c || "none"} onClick={async () => { onUpdateAction({ coverColor: c || null }); await updateCard(card.id, boardId, { coverColor: c || null }); router.refresh(); }} className={`h-8 rounded-md border ${card.coverColor === c ? "ring-2 ring-[#0c66e4]" : ""}`} style={{ background: c || "#f1f2f4" }} title={c || "Tanpa cover"} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#44546f] mb-2">Aksi</p>
              <div className="space-y-1.5">
                <button onClick={async () => { await copyCard(card.id, boardId); router.refresh(); onCloseAction(); }} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><Copy className="h-4 w-4" /> Salin kartu</button>
                <button onClick={async () => { await archiveCard(card.id, boardId, !card.isArchived); onUpdateAction({ isArchived: !card.isArchived }); router.refresh(); }} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-[#091e4224] rounded-md px-3 py-1.5 text-sm text-[#172b4d]"><Archive className="h-4 w-4" /> {card.isArchived ? "Buka arsip" : "Arsipkan"}</button>
                <button onClick={async () => { if (!confirm("Hapus kartu permanen?")) return; await deleteCard(card.id, boardId); router.refresh(); onCloseAction(); }} className="w-full flex items-center gap-2 bg-[#091e420f] hover:bg-red-100 rounded-md px-3 py-1.5 text-sm text-red-600"><Trash2 className="h-4 w-4" /> Hapus</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
