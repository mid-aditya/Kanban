"use client";
import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Tag,
  CheckSquare,
  Calendar,
  Palette,
  Copy,
  Trash2,
  MessageCircle,
  AlignLeft,
  Clock,
  Plus,
  Users,
  Paperclip,
  Archive,
  ExternalLink,
  Flag,
  Link2,
  Check,
  Pencil,
  ArrowRightLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { updateCard, deleteCard, copyCard, archiveCard, moveCardToList } from "@/lib/actions/cards";
import {
  createLabel,
  toggleCardLabel,
  createChecklist,
  addChecklistItem,
  toggleChecklistItem,
  deleteChecklistItem,
  deleteChecklist,
  addComment,
  updateComment,
  deleteComment,
  toggleCardMember,
  addAttachment,
  uploadAttachmentFile,
  deleteAttachment,
} from "@/lib/actions/card-extras";
import { PRIORITY_META, PRIORITY_OPTIONS } from "@/lib/priority";
import type { CardPriority } from "@/lib/templates";

const LABEL_COLORS = [
  "#2C3E35",
  "#B84A2C",
  "#8C6239",
  "#2B3440",
  "#57534E",
  "#991B1B",
  "#1D5B4C",
  "#6B4F3B",
];
const COVERS = ["", "#2C3E35", "#B84A2C", "#8C6239", "#2B3440", "#3A2D28", "#57534E", "#1E1C1A"];

function AvatarSmall({ name, email, image }: { name?: string | null; email?: string | null; image?: string | null }) {
  if (image) {
    return (
      <img
        src={image}
        alt={name ?? email ?? "Anggota"}
        width={32}
        height={32}
        className="h-8 w-8 rounded-full object-cover border border-border-subtle shrink-0"
      />
    );
  }
  const ch = (name || email || "U")[0]?.toUpperCase() || "U";
  return (
    <span
      aria-hidden="true"
      className="h-8 w-8 rounded-full bg-recessed border border-border-subtle text-ink font-mono text-xs font-medium grid place-items-center shrink-0"
    >
      {ch}
    </span>
  );
}

export function CardModal({
  card,
  boardId,
  lists,
  labels,
  activities,
  boardMembers,
  currentUserId,
  onCloseAction,
  onUpdateAction,
  onMoveListAction,
}: {
  card: any;
  boardId: string;
  lists: { id: string; title: string; isArchived?: boolean }[];
  labels: any[];
  activities: any[];
  boardMembers: any[];
  currentUserId: string;
  onCloseAction: () => void;
  onUpdateAction: (d: any) => void;
  onMoveListAction: (destListId: string) => void;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [title, setTitle] = useState(card.title);
  const [editingTitle, setEditingTitle] = useState(false);
  const [desc, setDesc] = useState(card.description ?? "");
  const [editingDesc, setEditingDesc] = useState(false);
  const [dueDate, setDueDate] = useState(card.dueDate ? new Date(card.dueDate).toISOString().slice(0, 10) : "");
  const [commentText, setCommentText] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [addingChecklistItemFor, setAddingChecklistItemFor] = useState<string | null>(null);
  const [newItemTitle, setNewItemTitle] = useState("");

  useEffect(() => {
    setTitle(card.title);
    setDesc(card.description ?? "");
    setDueDate(card.dueDate ? new Date(card.dueDate).toISOString().slice(0, 10) : "");
  }, [card.id, card.title, card.description, card.dueDate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseAction();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCloseAction]);

  const currentList = lists.find((l) => l.id === card.listId);
  const activeLists = lists.filter((l) => !l.isArchived);
  const currentPriority = (card.priority || "none") as CardPriority;

  async function saveTitle() {
    if (!title.trim() || title === card.title) {
      setTitle(card.title);
      setEditingTitle(false);
      return;
    }
    const clean = title.trim();
    onUpdateAction({ title: clean });
    setEditingTitle(false);
    startTransition(async () => {
      await updateCard(card.id, boardId, { title: clean });
      router.refresh();
    });
  }

  async function saveDesc() {
    onUpdateAction({ description: desc || null });
    setEditingDesc(false);
    startTransition(async () => {
      await updateCard(card.id, boardId, { description: desc || null });
      router.refresh();
    });
  }

  async function saveDueDate() {
    const d = dueDate ? new Date(dueDate) : null;
    onUpdateAction({ dueDate: d });
    setShowDates(false);
    startTransition(async () => {
      await updateCard(card.id, boardId, { dueDate: d });
      router.refresh();
    });
  }

  async function handlePriorityChange(nextPrio: CardPriority) {
    onUpdateAction({ priority: nextPrio });
    startTransition(async () => {
      await updateCard(card.id, boardId, { priority: nextPrio });
      router.refresh();
    });
  }

  async function handleMoveList(destListId: string) {
    if (destListId === card.listId) return;
    onMoveListAction(destListId);
    startTransition(async () => {
      await moveCardToList(card.id, card.listId, destListId, boardId);
      router.refresh();
    });
  }

  function handleCopyLink() {
    const url = `${window.location.origin}/b/${boardId}?card=${card.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail kartu ${card.title}`}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-auto p-3 sm:p-6 md:p-8"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={onCloseAction}
      />
      <div className="relative bg-surface text-ink border border-border-subtle rounded-xl w-full max-w-[820px] shadow-2xl overflow-hidden z-10 my-4 sm:my-8">
        {card.coverColor && <div className="h-20 w-full" style={{ backgroundColor: card.coverColor }} />}
        {card.isArchived && (
          <div className="bg-danger-bg text-danger text-xs font-medium px-5 py-2 flex items-center gap-2 border-b border-danger/20">
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kartu ini sedang diarsipkan</span>
          </div>
        )}

        <button
          type="button"
          onClick={onCloseAction}
          aria-label="Tutup detail kartu"
          className="absolute right-3 top-3 h-9 w-9 grid place-items-center rounded-lg bg-surface/90 border border-border-subtle hover:bg-recessed text-ink z-20"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Header */}
        <div className="px-5 sm:px-6 pt-6 pb-4 border-b border-border-subtle">
          <div className="pr-10">
            {editingTitle ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveTitle();
                }}
                className="space-y-2"
              >
                <label htmlFor="modal-card-title" className="sr-only">
                  Judul kartu
                </label>
                <Input
                  id="modal-card-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                  className="font-semibold text-lg"
                />
                <div className="flex gap-2">
                  <Button size="sm" type="submit">
                    Simpan
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() => {
                      setTitle(card.title);
                      setEditingTitle(false);
                    }}
                  >
                    Batal
                  </Button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                className="text-left text-xl sm:text-2xl font-display leading-snug text-ink hover:text-terracotta transition-colors"
              >
                {card.title}
              </button>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
              <div className="inline-flex items-center gap-1.5">
                <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <label htmlFor="modal-move-list" className="font-medium">
                  Daftar:
                </label>
                <select
                  id="modal-move-list"
                  value={card.listId}
                  onChange={(e) => handleMoveList(e.target.value)}
                  className="h-8 rounded-md border border-border-subtle bg-canvas px-2 text-xs font-medium text-ink"
                >
                  {activeLists.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                  {currentList?.isArchived && (
                    <option value={currentList.id}>{currentList.title} (Arsip)</option>
                  )}
                </select>
              </div>

              <div className="inline-flex items-center gap-1.5">
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <label htmlFor="modal-priority" className="font-medium">
                  Prioritas:
                </label>
                <select
                  id="modal-priority"
                  value={currentPriority}
                  onChange={(e) => handlePriorityChange(e.target.value as CardPriority)}
                  className="h-8 rounded-md border border-border-subtle bg-canvas px-2 text-xs font-medium text-ink"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_META[p].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(card.members?.length > 0 || card.labels?.length > 0 || card.dueDate) && (
              <div className="flex flex-wrap gap-5 mt-4 pt-3 border-t border-border-subtle/70">
                {card.members?.length > 0 && (
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted mb-1.5">
                      Anggota
                    </p>
                    <div className="flex -space-x-1.5">
                      {card.members.map((m: any) => (
                        <AvatarSmall key={m.id} name={m.name} email={m.email} image={m.image} />
                      ))}
                    </div>
                  </div>
                )}

                {card.labels?.length > 0 && (
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted mb-1.5">
                      Label
                    </p>
                    <div className="flex gap-1.5 flex-wrap items-center">
                      {card.labels.map((lb: any) => (
                        <span
                          key={lb.id}
                          className="px-2.5 py-1 rounded text-xs font-medium text-white"
                          style={{ backgroundColor: lb.color }}
                        >
                          {lb.name || lb.color}
                        </span>
                      ))}
                      <button
                        type="button"
                        aria-label="Kelola label kartu"
                        onClick={() => setShowLabels((v) => !v)}
                        className="h-7 w-7 rounded bg-recessed hover:bg-border-subtle/70 grid place-items-center text-ink"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {card.dueDate && (
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted mb-1.5">
                      Tenggat
                    </p>
                    <label className="inline-flex items-center gap-2 bg-canvas border border-border-subtle rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={!!card.isCompleted}
                        onChange={async (e) => {
                          onUpdateAction({ isCompleted: e.target.checked });
                          startTransition(async () => {
                            await updateCard(card.id, boardId, { isCompleted: e.target.checked });
                            router.refresh();
                          });
                        }}
                      />
                      <Clock className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                      <span className="font-mono">
                        {new Date(card.dueDate).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      {card.isCompleted && (
                        <span className="bg-olive text-olive-ink text-[10px] font-mono px-1.5 py-0.5 rounded">
                          Selesai
                        </span>
                      )}
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {actionError && (
          <div role="alert" className="mx-5 mt-4 rounded-lg bg-danger-bg text-danger px-3 py-2 text-xs font-medium">
            {actionError}
          </div>
        )}

        {/* Body */}
        <div className="flex flex-col md:flex-row gap-6 p-5 sm:p-6">
          {/* Main column */}
          <div className="flex-1 space-y-6 min-w-0">
            {/* Description */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                  <AlignLeft className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  <span>Deskripsi</span>
                </h3>
                {!editingDesc && (
                  <Button size="sm" variant="outline" onClick={() => setEditingDesc(true)}>
                    {card.description ? "Ubah" : "Tambah deskripsi"}
                  </Button>
                )}
              </div>

              {editingDesc ? (
                <div className="space-y-2">
                  <label htmlFor="card-desc-input" className="sr-only">
                    Deskripsi kartu (mendukung Markdown)
                  </label>
                  <Textarea
                    id="card-desc-input"
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    placeholder="Tulis detail tugas. Mendukung **tebal**, *miring*, `kode`, [tautan](url), dan daftar."
                    rows={5}
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveDesc}>
                      Simpan
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setDesc(card.description ?? "");
                        setEditingDesc(false);
                      }}
                    >
                      Batal
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingDesc(true)}
                  className="w-full text-left rounded-lg border border-border-subtle bg-canvas hover:border-border-strong p-3.5 text-sm transition-colors"
                >
                  {card.description ? (
                    <div className="prose prose-sm dark:prose-invert max-w-none text-sm leading-6 text-ink [&_a]:text-terracotta [&_a]:underline [&_code]:bg-recessed [&_code]:px-1 [&_code]:rounded [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-4">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{card.description}</ReactMarkdown>
                    </div>
                  ) : (
                    <span className="text-ink-muted">Tambahkan konteks, tautan, atau catatan kerja...</span>
                  )}
                </button>
              )}
            </section>

            {/* Attachments */}
            {card.attachments?.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  <span>Lampiran ({card.attachments.length})</span>
                </h3>
                <div className="space-y-2">
                  {card.attachments.map((a: any) => {
                    const isUpload = typeof a.url === "string" && a.url.startsWith("/uploads/");
                    const isImage = /\.(jpe?g|png|webp|gif)$/i.test(a.url ?? "");
                    return (
                      <div
                        key={a.id}
                        className="flex items-center gap-2.5 bg-canvas border border-border-subtle rounded-lg px-3 py-2"
                      >
                        {isUpload && isImage ? (
                          <img
                            src={a.url}
                            alt={a.name}
                            width={40}
                            height={40}
                            className="h-10 w-10 rounded object-cover shrink-0 border border-border-subtle"
                          />
                        ) : (
                          <Paperclip className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
                        )}
                        <a
                          href={a.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 text-sm text-terracotta hover:underline truncate inline-flex items-center gap-1"
                        >
                          <span className="truncate">{a.name}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          aria-label={`Hapus lampiran ${a.name}`}
                          onClick={async () => {
                            onUpdateAction({
                              attachments: card.attachments.filter((x: any) => x.id !== a.id),
                            });
                            await deleteAttachment(a.id, boardId);
                            router.refresh();
                          }}
                          className="h-8 w-8 grid place-items-center rounded-md hover:bg-danger-bg text-ink-muted hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Checklists */}
            {card.checklists?.map((ch: any) => {
              const chDone = ch.items.filter((it: any) => it.isCompleted).length;
              const chTotal = ch.items.length;
              const chPct = chTotal ? Math.round((chDone / chTotal) * 100) : 0;
              return (
                <section key={ch.id} className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                      <CheckSquare className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      <span>{ch.title}</span>
                    </h3>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger-bg hover:text-danger h-8"
                      onClick={async () => {
                        onUpdateAction({
                          checklists: card.checklists.filter((x: any) => x.id !== ch.id),
                        });
                        await deleteChecklist(ch.id, boardId);
                        router.refresh();
                      }}
                    >
                      Hapus
                    </Button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs tabular-nums text-ink-muted w-9">{chPct}%</span>
                    <div className="flex-1 h-2 bg-recessed rounded-full overflow-hidden">
                      <div
                        className="h-full bg-olive transition-all"
                        style={{ width: `${chPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {ch.items.map((it: any) => (
                      <div
                        key={it.id}
                        className="flex items-center gap-2.5 bg-canvas rounded-lg px-3 py-2 border border-border-subtle"
                      >
                        <input
                          id={`chk-${it.id}`}
                          type="checkbox"
                          checked={it.isCompleted}
                          onChange={async (e) => {
                            const next = e.target.checked;
                            onUpdateAction({
                              checklists: card.checklists.map((x: any) =>
                                x.id === ch.id
                                  ? {
                                      ...x,
                                      items: x.items.map((item: any) =>
                                        item.id === it.id ? { ...item, isCompleted: next } : item
                                      ),
                                    }
                                  : x
                              ),
                            });
                            await toggleChecklistItem(it.id, boardId, next);
                            router.refresh();
                          }}
                        />
                        <label
                          htmlFor={`chk-${it.id}`}
                          className={`flex-1 text-sm ${
                            it.isCompleted ? "line-through text-ink-muted" : "text-ink"
                          }`}
                        >
                          {it.title}
                        </label>
                        <button
                          type="button"
                          aria-label={`Hapus item ${it.title}`}
                          onClick={async () => {
                            onUpdateAction({
                              checklists: card.checklists.map((x: any) =>
                                x.id === ch.id
                                  ? { ...x, items: x.items.filter((item: any) => item.id !== it.id) }
                                  : x
                              ),
                            });
                            await deleteChecklistItem(it.id, boardId);
                            router.refresh();
                          }}
                          className="h-7 w-7 grid place-items-center rounded hover:bg-danger-bg text-ink-muted hover:text-danger"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}

                    {addingChecklistItemFor === ch.id ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!newItemTitle.trim()) return;
                          const created = await addChecklistItem(ch.id, boardId, newItemTitle.trim());
                          onUpdateAction({
                            checklists: card.checklists.map((x: any) =>
                              x.id === ch.id ? { ...x, items: [...x.items, created] } : x
                            ),
                          });
                          setNewItemTitle("");
                          setAddingChecklistItemFor(null);
                          router.refresh();
                        }}
                        className="space-y-2 pt-1"
                      >
                        <label htmlFor={`new-chk-item-${ch.id}`} className="sr-only">
                          Judul item checklist
                        </label>
                        <Input
                          id={`new-chk-item-${ch.id}`}
                          value={newItemTitle}
                          onChange={(e) => setNewItemTitle(e.target.value)}
                          placeholder="Tulis item baru..."
                          autoFocus
                        />
                        <div className="flex gap-2">
                          <Button size="sm" type="submit">
                            Tambah
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            type="button"
                            onClick={() => setAddingChecklistItemFor(null)}
                          >
                            Batal
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-1"
                        onClick={() => setAddingChecklistItemFor(ch.id)}
                      >
                        Tambah item
                      </Button>
                    )}
                  </div>
                </section>
              );
            })}

            {/* Comments & Activity */}
            <section className="space-y-4 pt-2 border-t border-border-subtle">
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                <span>Komentar & Aktivitas</span>
              </h3>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!commentText.trim()) return;
                  const t = commentText.trim();
                  setCommentText("");
                  try {
                    await addComment(card.id, boardId, t);
                    router.refresh();
                  } catch (err: any) {
                    setActionError(err?.message ?? "Gagal menambahkan komentar.");
                  }
                }}
                className="space-y-2"
              >
                <label htmlFor="card-comment-input" className="sr-only">
                  Tulis komentar baru
                </label>
                <Textarea
                  id="card-comment-input"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Tulis catatan atau komentar untuk anggota tim..."
                  rows={2}
                />
                <Button size="sm" type="submit" disabled={!commentText.trim()}>
                  Kirim komentar
                </Button>
              </form>

              <div className="space-y-3">
                {card.comments?.map((cm: any) => {
                  const isMine = cm.userId === currentUserId;
                  const isEditing = editingCommentId === cm.id;
                  return (
                    <div key={cm.id} className="flex gap-2.5">
                      <AvatarSmall name={cm.user?.name} image={cm.user?.image} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-ink">
                              {cm.user?.name ?? "Pengguna"}
                            </span>
                            <span className="font-mono text-[11px] text-ink-muted">
                              {new Date(cm.createdAt).toLocaleString("id-ID")}
                            </span>
                          </div>
                          {isMine && !isEditing && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label="Edit komentar"
                                onClick={() => {
                                  setEditingCommentId(cm.id);
                                  setEditingCommentText(cm.text);
                                }}
                                className="h-7 w-7 grid place-items-center rounded hover:bg-recessed text-ink-muted hover:text-ink"
                              >
                                <Pencil className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label="Hapus komentar"
                                onClick={async () => {
                                  onUpdateAction({
                                    comments: card.comments.filter((x: any) => x.id !== cm.id),
                                  });
                                  await deleteComment(cm.id, boardId);
                                  router.refresh();
                                }}
                                className="h-7 w-7 grid place-items-center rounded hover:bg-danger-bg text-ink-muted hover:text-danger"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </div>

                        {isEditing ? (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!editingCommentText.trim()) return;
                              const nextText = editingCommentText.trim();
                              onUpdateAction({
                                comments: card.comments.map((x: any) =>
                                  x.id === cm.id ? { ...x, text: nextText } : x
                                ),
                              });
                              setEditingCommentId(null);
                              await updateComment(cm.id, boardId, nextText);
                              router.refresh();
                            }}
                            className="space-y-2"
                          >
                            <Textarea
                              value={editingCommentText}
                              onChange={(e) => setEditingCommentText(e.target.value)}
                              rows={2}
                              autoFocus
                            />
                            <div className="flex gap-2">
                              <Button size="sm" type="submit">
                                Simpan
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                type="button"
                                onClick={() => setEditingCommentId(null)}
                              >
                                Batal
                              </Button>
                            </div>
                          </form>
                        ) : (
                          <div className="bg-canvas rounded-lg border border-border-subtle px-3 py-2 text-sm text-ink whitespace-pre-wrap">
                            {cm.text}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {activities.slice(0, 6).map((a: any) => (
                  <div key={a.id} className="text-xs text-ink-muted flex items-baseline justify-between gap-2 pl-2 border-l-2 border-border-subtle">
                    <span>{a.details}</span>
                    <span className="font-mono text-[10px] shrink-0">
                      {new Date(a.createdAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>
                ))}

                {(!card.comments || card.comments.length === 0) && activities.length === 0 && (
                  <p className="text-xs text-ink-muted">Belum ada komentar atau riwayat aktivitas.</p>
                )}
              </div>
            </section>
          </div>

          {/* Right Action Sidebar */}
          <aside className="w-full md:w-[210px] shrink-0 space-y-5">
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted mb-2">
                Tambahkan ke kartu
              </p>

              <button
                type="button"
                onClick={() => setShowMembers((v) => !v)}
                className="w-full flex items-center gap-2 bg-recessed hover:bg-border-subtle/70 rounded-lg px-3 py-2 text-xs font-medium text-ink"
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Anggota</span>
              </button>
              {showMembers && (
                <div className="bg-canvas rounded-lg border border-border-subtle p-3 space-y-2">
                  <p className="text-xs font-semibold text-ink">Anggota papan</p>
                  {boardMembers.length === 0 && (
                    <p className="text-xs text-ink-muted">Undang anggota melalui menu papan.</p>
                  )}
                  {boardMembers.map((m: any) => {
                    const active = card.members?.some((cm: any) => cm.id === m.id);
                    return (
                      <label
                        key={m.id}
                        className="flex items-center gap-2 hover:bg-recessed rounded px-1.5 py-1 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={!!active}
                          onChange={async () => {
                            const isAdd = !active;
                            onUpdateAction({
                              members: isAdd
                                ? [...(card.members ?? []), m]
                                : (card.members ?? []).filter((x: any) => x.id !== m.id),
                            });
                            await toggleCardMember(card.id, m.id, boardId);
                            router.refresh();
                          }}
                        />
                        <span className="truncate flex-1 text-ink">{m.name ?? m.email}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className="w-full flex items-center gap-2 bg-recessed hover:bg-border-subtle/70 rounded-lg px-3 py-2 text-xs font-medium text-ink"
              >
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Label</span>
              </button>
              {showLabels && (
                <div className="bg-canvas rounded-lg border border-border-subtle p-3 space-y-2.5">
                  <p className="text-xs font-semibold text-ink">Label papan</p>
                  {labels.map((lb: any) => {
                    const active = card.labels?.some((cl: any) => cl.id === lb.id);
                    return (
                      <label key={lb.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={!!active}
                          onChange={async () => {
                            onUpdateAction({
                              labels: active
                                ? card.labels.filter((x: any) => x.id !== lb.id)
                                : [...(card.labels ?? []), lb],
                            });
                            await toggleCardLabel(card.id, lb.id, boardId);
                            router.refresh();
                          }}
                        />
                        <span
                          className="flex-1 h-7 rounded px-2 flex items-center text-xs font-medium text-white"
                          style={{ backgroundColor: lb.color }}
                        >
                          {lb.name || lb.color}
                        </span>
                      </label>
                    );
                  })}
                  <div className="border-t border-border-subtle pt-2.5 space-y-2">
                    <label htmlFor="new-label-name" className="sr-only">
                      Nama label baru
                    </label>
                    <Input
                      id="new-label-name"
                      placeholder="Nama label baru"
                      value={newLabelName}
                      onChange={(e) => setNewLabelName(e.target.value)}
                      className="h-8 text-xs"
                    />
                    <div className="flex gap-1.5 flex-wrap">
                      {LABEL_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Pilih warna label ${c}`}
                          onClick={() => setNewLabelColor(c)}
                          className={`h-6 w-6 rounded-md ${
                            newLabelColor === c ? "ring-2 ring-terracotta ring-offset-1 ring-offset-canvas" : ""
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <Button
                      size="sm"
                      className="w-full h-8"
                      onClick={async () => {
                        await createLabel(boardId, newLabelName, newLabelColor);
                        setNewLabelName("");
                        router.refresh();
                      }}
                    >
                      Buat label
                    </Button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowChecklist((v) => !v)}
                className="w-full flex items-center gap-2 bg-recessed hover:bg-border-subtle/70 rounded-lg px-3 py-2 text-xs font-medium text-ink"
              >
                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Checklist</span>
              </button>
              {showChecklist && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!checklistTitle.trim()) return;
                    const created = await createChecklist(card.id, boardId, checklistTitle.trim());
                    onUpdateAction({
                      checklists: [...(card.checklists ?? []), { ...created, items: [] }],
                    });
                    setChecklistTitle("");
                    setShowChecklist(false);
                    router.refresh();
                  }}
                  className="bg-canvas rounded-lg border border-border-subtle p-3 space-y-2"
                >
                  <label htmlFor="new-checklist-title" className="sr-only">
                    Judul checklist
                  </label>
                  <Input
                    id="new-checklist-title"
                    placeholder="Judul checklist"
                    value={checklistTitle}
                    onChange={(e) => setChecklistTitle(e.target.value)}
                    autoFocus
                    className="h-8 text-xs"
                  />
                  <Button size="sm" type="submit" className="w-full h-8">
                    Tambah
                  </Button>
                </form>
              )}

              <button
                type="button"
                onClick={() => setShowDates((v) => !v)}
                className="w-full flex items-center gap-2 bg-recessed hover:bg-border-subtle/70 rounded-lg px-3 py-2 text-xs font-medium text-ink"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tenggat</span>
              </button>
              {showDates && (
                <div className="bg-canvas rounded-lg border border-border-subtle p-3 space-y-2">
                  <label htmlFor="card-due-date" className="block text-xs font-medium text-ink">
                    Tanggal jatuh tempo
                  </label>
                  <Input
                    id="card-due-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <div className="flex gap-1.5">
                    <Button size="sm" className="flex-1 h-8" onClick={saveDueDate}>
                      Simpan
                    </Button>
                    {dueDate && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8"
                        onClick={() => {
                          setDueDate("");
                          onUpdateAction({ dueDate: null });
                          setShowDates(false);
                          startTransition(async () => {
                            await updateCard(card.id, boardId, { dueDate: null });
                            router.refresh();
                          });
                        }}
                      >
                        Hapus
                      </Button>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowAttachment((v) => !v)}
                className="w-full flex items-center gap-2 bg-recessed hover:bg-border-subtle/70 rounded-lg px-3 py-2 text-xs font-medium text-ink"
              >
                <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lampiran</span>
              </button>
              {showAttachment && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setActionError(null);
                    try {
                      if (selectedFile) {
                        const fd = new FormData();
                        fd.set("file", selectedFile);
                        const created = await uploadAttachmentFile(card.id, boardId, fd);
                        onUpdateAction({ attachments: [...(card.attachments ?? []), created] });
                        setSelectedFile(null);
                        setShowAttachment(false);
                        router.refresh();
                        return;
                      }
                      if (!attachmentUrl.trim() || !attachmentName.trim()) return;
                      const created = await addAttachment(
                        card.id,
                        boardId,
                        attachmentUrl.trim(),
                        attachmentName.trim()
                      );
                      onUpdateAction({ attachments: [...(card.attachments ?? []), created] });
                      setAttachmentUrl("");
                      setAttachmentName("");
                      setShowAttachment(false);
                      router.refresh();
                    } catch (err: any) {
                      setActionError(err?.message ?? "Gagal menambahkan lampiran.");
                    }
                  }}
                  className="bg-canvas rounded-lg border border-border-subtle p-3 space-y-2"
                >
                  <label htmlFor="card-file-upload" className="block text-xs font-medium text-ink">
                    Unggah berkas (maks 10MB)
                  </label>
                  <input
                    id="card-file-upload"
                    type="file"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                    className="block w-full text-xs text-ink-muted file:mr-2 file:rounded file:border-0 file:bg-recessed file:px-2 file:py-1 file:text-xs file:text-ink"
                  />
                  <div className="border-t border-border-subtle pt-2 space-y-1.5">
                    <label htmlFor="att-name" className="block text-xs font-medium text-ink">
                      Atau tempel tautan
                    </label>
                    <Input
                      id="att-name"
                      placeholder="Nama lampiran"
                      value={attachmentName}
                      onChange={(e) => setAttachmentName(e.target.value)}
                      className="h-8 text-xs"
                    />
                    <Input
                      aria-label="URL lampiran"
                      placeholder="https://..."
                      value={attachmentUrl}
                      onChange={(e) => setAttachmentUrl(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <Button size="sm" type="submit" className="w-full h-8">
                    Tambah lampiran
                  </Button>
                </form>
              )}

              <button
                type="button"
                onClick={() => setShowCover((v) => !v)}
                className="w-full flex items-center gap-2 bg-recessed hover:bg-border-subtle/70 rounded-lg px-3 py-2 text-xs font-medium text-ink"
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sampul</span>
              </button>
              {showCover && (
                <div className="bg-canvas rounded-lg border border-border-subtle p-3 space-y-2">
                  <p className="text-xs font-semibold text-ink">Warna sampul</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {COVERS.map((c) => (
                      <button
                        key={c || "none"}
                        type="button"
                        aria-label={c ? `Sampul ${c}` : "Tanpa sampul"}
                        onClick={async () => {
                          onUpdateAction({ coverColor: c || null });
                          await updateCard(card.id, boardId, { coverColor: c || null });
                          router.refresh();
                        }}
                        className={`h-8 rounded-md border ${
                          card.coverColor === (c || null)
                            ? "ring-2 ring-terracotta ring-offset-1 ring-offset-canvas"
                            : "border-border-subtle"
                        }`}
                        style={{ backgroundColor: c || "transparent" }}
                      >
                        {!c && <span className="text-[10px] text-ink-muted">Off</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5 pt-3 border-t border-border-subtle">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted mb-2">
                Aksi
              </p>

              <button
                type="button"
                onClick={handleCopyLink}
                className="w-full flex items-center gap-2 bg-recessed hover:bg-border-subtle/70 rounded-lg px-3 py-2 text-xs font-medium text-ink"
              >
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 text-olive" aria-hidden="true" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copiedLink ? "Tautan disalin" : "Salin tautan kartu"}</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  await copyCard(card.id, boardId);
                  router.refresh();
                  onCloseAction();
                }}
                className="w-full flex items-center gap-2 bg-recessed hover:bg-border-subtle/70 rounded-lg px-3 py-2 text-xs font-medium text-ink"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Salin kartu</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  await archiveCard(card.id, boardId, !card.isArchived);
                  onUpdateAction({ isArchived: !card.isArchived });
                  router.refresh();
                }}
                className="w-full flex items-center gap-2 bg-recessed hover:bg-border-subtle/70 rounded-lg px-3 py-2 text-xs font-medium text-ink"
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{card.isArchived ? "Buka arsip" : "Arsipkan kartu"}</span>
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full flex items-center gap-2 bg-danger-bg/60 hover:bg-danger-bg rounded-lg px-3 py-2 text-xs font-medium text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hapus permanen</span>
                </button>
              ) : (
                <div className="p-2.5 rounded-lg bg-danger-bg space-y-2">
                  <p className="text-xs text-danger font-medium">Hapus kartu ini permanen?</p>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="destructive"
                      className="flex-1 h-8"
                      onClick={async () => {
                        await deleteCard(card.id, boardId);
                        router.refresh();
                        onCloseAction();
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
          </aside>
        </div>
      </div>
    </div>
  );
}
