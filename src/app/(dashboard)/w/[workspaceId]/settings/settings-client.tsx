"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updateWorkspace, removeWorkspaceMember, deleteWorkspace } from "@/lib/actions/workspaces";
import { inviteWorkspaceMember } from "@/lib/actions/card-extras";
import { ArrowLeft, Trash2, UserMinus, Crown, Shield } from "lucide-react";

type Props = {
  workspace: { id: string; name: string; description: string | null; ownerId: string };
  members: Array<{ workspaceId: string; userId: string; role: string; user: { id: string; name: string | null; email: string; image: string | null } | null }>;
  owner: { id: string; name: string | null; email: string; image: string | null } | null;
  boards: Array<{ id: string; title: string; imageThumbUrl: string | null }>;
  currentUserId: string;
};

export function WorkspaceSettingsClient({ workspace, members, owner, boards, currentUserId }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState(workspace.name);
  const [description, setDescription] = useState(workspace.description ?? "");
  const [inviteEmail, setInviteEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const isOwner = currentUserId === workspace.ownerId;

  function flashOk(m: string) { setMsg(m); setErr(null); setTimeout(() => setMsg(null), 2500); }
  function flashErr(m: string) { setErr(m); setMsg(null); }

  async function onSave() {
    setErr(null);
    try {
      await updateWorkspace(workspace.id, { name: name.trim(), description: description.trim() });
      flashOk("Workspace diperbarui");
      router.refresh();
    } catch (e: any) { flashErr(e.message ?? "Gagal menyimpan"); }
  }

  async function onInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      await inviteWorkspaceMember(workspace.id, inviteEmail.trim());
      setInviteEmail("");
      flashOk("Undangan terkirim");
      router.refresh();
    } catch (e: any) { flashErr(e.message ?? "Gagal mengundang"); }
  }

  async function onRemove(userId: string) {
    if (!confirm("Hapus anggota ini dari workspace?")) return;
    try { await removeWorkspaceMember(workspace.id, userId); flashOk("Anggota dihapus"); router.refresh(); }
    catch (e: any) { flashErr(e.message ?? "Gagal menghapus"); }
  }

  async function onDelete() {
    if (!confirm(`Hapus workspace "${workspace.name}" permanen? Semua papan di dalamnya ikut terhapus.`)) return;
    try { await deleteWorkspace(workspace.id); router.push("/boards"); }
    catch (e: any) { flashErr(e.message ?? "Gagal menghapus workspace"); }
  }

  return (
    <div className="max-w-[860px] mx-auto p-6 space-y-6">
      <Link href="/boards" className="inline-flex items-center gap-1.5 text-sm text-[#6B6B6B] hover:text-[#0A0A0A]">
        <ArrowLeft className="h-4 w-4" /> Kembali ke Boards
      </Link>

      <div className="flex items-center gap-3">
        <span className="h-10 w-10 rounded-xl bg-[#0A0A0A] text-white grid place-items-center font-medium">{workspace.name[0]?.toUpperCase()}</span>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Pengaturan Workspace</h1>
          <p className="text-sm text-[#6B6B6B]">{workspace.name} · {members.length} anggota · {boards.length} papan</p>
        </div>
      </div>

      {msg && <div className="bg-[#E8F5E9] border border-[#A5D6A7] text-[#2E7D32] text-sm rounded-xl px-3 py-2">{msg}</div>}
      {err && <div className="bg-[#FCE8E8] border border-[#E5A0A0] text-[#B42318] text-sm rounded-xl px-3 py-2">{err}</div>}

      <div className="bg-white rounded-2xl border p-6 space-y-4">
        <h2 className="font-semibold">Umum</h2>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-[#44546f]">Nama workspace</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" placeholder="Nama workspace" />
          </div>
          <div>
            <label className="text-xs font-medium text-[#44546f]">Deskripsi</label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1" placeholder="Deskripsi singkat (opsional)" rows={3} />
          </div>
          <Button onClick={onSave} disabled={isPending || !name.trim()}>Simpan perubahan</Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Shield className="h-4 w-4" /> Anggota ({members.length})</h2>
        {owner && (
          <div className="flex items-center gap-2 text-sm bg-[#FCFCF9] border rounded-xl px-3 py-2">
            <Crown className="h-4 w-4 text-[#E8B44A]" />
            <img src={owner.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${owner.name ?? owner.email}`} alt="" className="h-7 w-7 rounded-full object-cover" />
            <span className="font-medium">{owner.name ?? owner.email}</span>
            <span className="text-xs text-[#8A8A8A]">{owner.email}</span>
            <span className="ml-auto text-xs bg-[#0A0A0A] text-white px-2 py-0.5 rounded-full">Owner</span>
          </div>
        )}
        <div className="divide-y">
          {members.map((m) => (
            <div key={m.userId} className="flex items-center gap-3 py-2.5">
              <img src={m.user?.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${m.user?.name ?? m.userId}`} alt="" className="h-8 w-8 rounded-full object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{m.user?.name ?? "—"}</p>
                <p className="text-xs text-[#6B6B6B] truncate">{m.user?.email ?? m.userId}</p>
              </div>
              <span className="text-xs bg-[#091e420f] px-2 py-1 rounded-full capitalize">{m.role}</span>
              {(isOwner || m.userId === currentUserId) && m.userId !== workspace.ownerId && (
                <button onClick={() => onRemove(m.userId)} className="h-8 w-8 grid place-items-center rounded-full hover:bg-red-50 text-[#6B6B6B] hover:text-red-600" title="Hapus anggota">
                  <UserMinus className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={onInvite} className="flex gap-2">
          <Input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="Undang via email (user harus sudah daftar)" className="flex-1" />
          <Button type="submit" disabled={!inviteEmail.trim()}>Undang</Button>
        </form>
        <p className="text-xs text-[#8A8A8A]">Hanya owner atau member workspace yang bisa mengundang. Email harus sudah terdaftar di aplikasi.</p>
      </div>

      <div className="bg-white rounded-2xl border p-6 space-y-3">
        <h2 className="font-semibold">Papan di workspace ini ({boards.length})</h2>
        {boards.length === 0 ? <p className="text-sm text-[#8A8A8A]">Belum ada papan</p> : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {boards.map((b) => (
              <Link key={b.id} href={`/b/${b.id}`} className="flex items-center gap-2 border rounded-xl px-3 py-2.5 hover:bg-[#FCFCF9]">
                <span className="h-8 w-12 rounded-lg bg-[#0A0A0A] shrink-0 bg-cover bg-center border" style={b.imageThumbUrl ? { backgroundImage: `url(${b.imageThumbUrl})` } : {}} />
                <span className="text-sm font-medium truncate">{b.title}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {isOwner && (
        <div className="bg-white rounded-2xl border border-red-200 p-6 space-y-3">
          <h2 className="font-semibold text-red-600">Zona berbahaya</h2>
          <p className="text-sm text-[#6B6B6B]">Menghapus workspace akan menghapus semua papan, daftar, dan kartu di dalamnya secara permanen.</p>
          <Button variant="destructive" onClick={onDelete} className="gap-2"><Trash2 className="h-4 w-4" /> Hapus workspace permanen</Button>
        </div>
      )}
    </div>
  );
}
