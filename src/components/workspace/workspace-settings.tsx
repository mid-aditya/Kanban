"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Trash2, UserMinus, Mail, Shield } from "lucide-react";
import { updateWorkspace, deleteWorkspace, removeWorkspaceMember } from "@/lib/actions/workspaces";
import { inviteWorkspaceMember } from "@/lib/actions/card-extras";

export function WorkspaceSettings({
  workspace,
  members,
  currentUserId,
  isOwner,
}: {
  workspace: { id: string; name: string; description: string | null };
  members: { id: string; name: string | null; email: string; image: string | null; role: string }[];
  currentUserId: string;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState(workspace.name);
  const [description, setDescription] = useState(workspace.description ?? "");
  const [inviteEmail, setInviteEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await updateWorkspace(workspace.id, { name, description });
      setMsg("Tersimpan");
      router.refresh();
    } catch (err: any) {
      setMsg(err.message);
    }
  }
  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setMsg(null);
    try {
      await inviteWorkspaceMember(workspace.id, inviteEmail.trim());
      setInviteEmail("");
      setMsg("Undangan terkirim");
      router.refresh();
    } catch (err: any) {
      setMsg(err.message);
    }
  }

  return (
    <div className="max-w-[760px] mx-auto p-6 md:p-8 space-y-8">
      <div>
        <h1 className="font-display text-[22px] tracking-[-0.02em]">Workspace settings</h1>
        <p className="text-[13px] text-[#6B6B6B] mt-1">Kelola nama, deskripsi, anggota & hapus workspace</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-black/10 p-5 space-y-4">
        <h2 className="font-medium text-sm flex items-center gap-2">
          <Shield className="h-4 w-4" /> Umum
        </h2>
        <div className="space-y-2">
          <label className="text-xs font-medium text-[#44546f]">Nama workspace</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-[#44546f]">Deskripsi</label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Deskripsi workspace..." />
        </div>
        <div className="flex items-center gap-2">
          <Button type="submit" size="sm" className="rounded-full bg-[#0A0A0A] text-white">
            Simpan
          </Button>
          {msg && <span className="text-xs text-[#626f86]">{msg}</span>}
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-black/10 p-5 space-y-4">
        <h2 className="font-medium text-sm flex items-center gap-2">
          <Mail className="h-4 w-4" /> Undang anggota
        </h2>
        <p className="text-xs text-[#8A8A8A]">User harus sudah daftar (email terdaftar) — otomatis jadi anggota workspace</p>
        <form onSubmit={handleInvite} className="flex gap-2">
          <Input placeholder="email@contoh.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="flex-1 h-9" />
          <Button type="submit" size="sm" className="rounded-full h-9">
            Undang
          </Button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-black/10 p-5 space-y-3">
        <h2 className="font-medium text-sm">Anggota — {members.length}</h2>
        <div className="divide-y divide-black/5">
          {members.map((m) => (
            <div key={m.id} className="flex items-center gap-3 py-3">
              <img src={m.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${m.name ?? m.email}`} alt="" className="h-8 w-8 rounded-full object-cover border" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{m.name ?? m.email}</p>
                <p className="text-xs text-[#8A8A8A] truncate">
                  {m.email} • {m.role}
                </p>
              </div>
              <button
                onClick={() =>
                  startTransition(async () => {
                    if (!confirm(`Hapus ${m.email} dari workspace?`)) return;
                    try {
                      await removeWorkspaceMember(workspace.id, m.id);
                      router.refresh();
                    } catch (e: any) {
                      alert(e.message);
                    }
                  })
                }
                disabled={isPending || m.role === "owner"}
                className="h-8 px-3 rounded-full text-xs border hover:bg-red-50 text-[#6B6B6B] hover:text-red-600 disabled:opacity-40 flex items-center gap-1"
                title={m.role === "owner" ? "Owner tidak bisa dihapus" : "Hapus anggota"}
              >
                <UserMinus className="h-3.5 w-3.5" /> {m.id === currentUserId ? "Keluar" : "Hapus"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {isOwner && (
        <div className="bg-[#fff1f0] rounded-2xl border border-red-200 p-5 space-y-3">
          <h2 className="font-medium text-sm text-[#ae2a19] flex items-center gap-2">
            <Trash2 className="h-4 w-4" /> Zona berbahaya
          </h2>
          <p className="text-xs text-[#6B6B6B]">Hapus workspace akan menghapus semua papan & data di dalamnya — tidak bisa dibatalkan.</p>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full bg-[#ae2a19] text-white hover:bg-[#9a2416]"
            onClick={() =>
              startTransition(async () => {
                if (!confirm(`Hapus workspace "${workspace.name}" permanen?`)) return;
                try {
                  await deleteWorkspace(workspace.id);
                  router.push("/boards");
                } catch (e: any) {
                  alert(e.message);
                }
              })
            }
          >
            Hapus workspace permanen
          </Button>
        </div>
      )}
    </div>
  );
}
