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
  members: Array<{
    workspaceId: string;
    userId: string;
    role: string;
    user: { id: string; name: string | null; email: string; image: string | null } | null;
  }>;
  owner: { id: string; name: string | null; email: string; image: string | null } | null;
  boards: Array<{ id: string; title: string; imageThumbUrl: string | null; backgroundColor?: string | null }>;
  currentUserId: string;
};

function AvatarBadge({ name, email, image }: { name?: string | null; email?: string | null; image?: string | null }) {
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
  const initial = (name || email || "U")[0]?.toUpperCase() || "U";
  return (
    <span
      aria-hidden="true"
      className="h-8 w-8 rounded-full bg-recessed border border-border-subtle text-ink font-mono text-xs font-medium grid place-items-center shrink-0"
    >
      {initial}
    </span>
  );
}

export function WorkspaceSettingsClient({ workspace, members, owner, boards, currentUserId }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState(workspace.name);
  const [description, setDescription] = useState(workspace.description ?? "");
  const [inviteEmail, setInviteEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isOwner = currentUserId === workspace.ownerId;

  function flashOk(m: string) {
    setMsg(m);
    setErr(null);
    setTimeout(() => setMsg(null), 3000);
  }
  function flashErr(m: string) {
    setErr(m);
    setMsg(null);
  }

  function onSave(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    startTransition(async () => {
      try {
        await updateWorkspace(workspace.id, { name: name.trim(), description: description.trim() });
        flashOk("Pengaturan workspace berhasil disimpan.");
        router.refresh();
      } catch (e: any) {
        flashErr(e?.message ?? "Gagal menyimpan perubahan.");
      }
    });
  }

  async function onInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      await inviteWorkspaceMember(workspace.id, inviteEmail.trim());
      setInviteEmail("");
      flashOk("Anggota berhasil ditambahkan ke workspace.");
      router.refresh();
    } catch (e: any) {
      flashErr(e?.message ?? "Gagal mengundang anggota.");
    }
  }

  async function onRemove(userId: string) {
    try {
      await removeWorkspaceMember(workspace.id, userId);
      flashOk("Anggota dihapus dari workspace.");
      router.refresh();
    } catch (e: any) {
      flashErr(e?.message ?? "Gagal menghapus anggota.");
    }
  }

  async function onDelete() {
    try {
      await deleteWorkspace(workspace.id);
      router.push("/boards");
      router.refresh();
    } catch (e: any) {
      flashErr(e?.message ?? "Gagal menghapus workspace.");
    }
  }

  return (
    <div className="max-w-[860px] mx-auto p-4 sm:p-6 md:p-8 space-y-6">
      <Link
        href="/boards"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink py-1"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Kembali ke Papan</span>
      </Link>

      <div className="flex items-center gap-3.5">
        <span className="h-11 w-11 rounded-xl bg-ink text-canvas grid place-items-center font-mono text-base font-medium shrink-0">
          {workspace.name[0]?.toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-3xl leading-none text-ink">Pengaturan Workspace</h1>
          <p className="text-sm text-ink-muted mt-1">
            {workspace.name} · {members.length} anggota · {boards.length} papan
          </p>
        </div>
      </div>

      {msg && (
        <div
          role="status"
          className="rounded-lg border border-olive/40 bg-olive/10 text-ink px-4 py-2.5 text-sm font-medium"
        >
          {msg}
        </div>
      )}
      {err && (
        <div
          role="alert"
          className="rounded-lg border border-danger/40 bg-danger-bg text-danger px-4 py-2.5 text-sm font-medium"
        >
          {err}
        </div>
      )}

      <form onSubmit={onSave} className="bg-surface rounded-xl border border-border-subtle p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-ink">Informasi Umum</h2>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="settings-ws-name" className="block text-xs font-medium text-ink">
              Nama workspace
            </label>
            <Input
              id="settings-ws-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama workspace"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="settings-ws-desc" className="block text-xs font-medium text-ink">
              Deskripsi
            </label>
            <Textarea
              id="settings-ws-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi singkat ruang kerja (opsional)"
              rows={3}
            />
          </div>
          <Button type="submit" disabled={isPending || !name.trim()}>
            {isPending ? "Menyimpan..." : "Simpan perubahan"}
          </Button>
        </div>
      </form>

      <section className="bg-surface rounded-xl border border-border-subtle p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-ink flex items-center gap-2">
          <Shield className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          <span>Anggota ({members.length})</span>
        </h2>

        {owner && (
          <div className="flex flex-wrap items-center gap-2.5 text-sm bg-canvas border border-border-subtle rounded-lg px-3 py-2.5">
            <Crown className="h-4 w-4 text-terracotta shrink-0" aria-hidden="true" />
            <AvatarBadge name={owner.name} email={owner.email} image={owner.image} />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-ink truncate">{owner.name ?? owner.email}</p>
              <p className="text-xs text-ink-muted truncate">{owner.email}</p>
            </div>
            <span className="font-mono text-[11px] bg-ink text-canvas px-2 py-0.5 rounded">Owner</span>
          </div>
        )}

        <div className="divide-y divide-border-subtle">
          {members.map((m) => (
            <div key={m.userId} className="flex items-center gap-3 py-3">
              <AvatarBadge name={m.user?.name} email={m.user?.email} image={m.user?.image} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink truncate">{m.user?.name ?? "Pengguna"}</p>
                <p className="text-xs text-ink-muted truncate">{m.user?.email ?? m.userId}</p>
              </div>
              <span className="font-mono text-[11px] bg-recessed text-ink px-2 py-0.5 rounded capitalize">
                {m.role}
              </span>
              {(isOwner || m.userId === currentUserId) && m.userId !== workspace.ownerId && (
                <button
                  type="button"
                  onClick={() => onRemove(m.userId)}
                  aria-label={`Hapus ${m.user?.name ?? m.user?.email ?? "anggota"}`}
                  className="h-9 w-9 grid place-items-center rounded-lg hover:bg-danger-bg text-ink-muted hover:text-danger"
                >
                  <UserMinus className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={onInvite} className="flex flex-col sm:flex-row gap-2 pt-2">
          <label htmlFor="settings-invite-email" className="sr-only">
            Email anggota baru
          </label>
          <Input
            id="settings-invite-email"
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="Undang via email (akun harus sudah terdaftar)"
            className="flex-1"
            required
          />
          <Button type="submit" disabled={!inviteEmail.trim()}>
            Undang anggota
          </Button>
        </form>
      </section>

      <section className="bg-surface rounded-xl border border-border-subtle p-5 sm:p-6 space-y-3">
        <h2 className="text-base font-semibold text-ink">Papan di workspace ini ({boards.length})</h2>
        {boards.length === 0 ? (
          <p className="text-sm text-ink-muted">Belum ada papan di workspace ini.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {boards.map((b) => (
              <Link
                key={b.id}
                href={`/b/${b.id}`}
                className="flex items-center gap-3 border border-border-subtle rounded-lg px-3 py-2.5 bg-canvas hover:bg-recessed transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="h-8 w-12 rounded-md shrink-0 bg-cover bg-center border border-border-subtle"
                  style={
                    b.imageThumbUrl
                      ? { backgroundImage: `url(${b.imageThumbUrl})` }
                      : { backgroundColor: b.backgroundColor || "#2C3E35" }
                  }
                />
                <span className="text-sm font-medium text-ink truncate">{b.title}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {isOwner && (
        <section className="bg-surface rounded-xl border border-danger/40 p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-semibold text-danger">Zona berbahaya</h2>
          <p className="text-sm text-ink-muted">
            Menghapus workspace akan menghapus permanen seluruh papan, daftar, dan kartu di dalamnya.
          </p>
          {!confirmDelete ? (
            <Button variant="destructive" onClick={() => setConfirmDelete(true)} className="gap-2">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Hapus workspace</span>
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button variant="destructive" onClick={onDelete}>
                Ya, hapus permanen &quot;{workspace.name}&quot;
              </Button>
              <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                Batal
              </Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
