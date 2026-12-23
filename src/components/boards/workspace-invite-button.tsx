"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inviteWorkspaceMember } from "@/lib/actions/card-extras";

export function WorkspaceInviteButton({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setMsg(null);
    setLoading(true);
    try {
      await inviteWorkspaceMember(workspaceId, email.trim());
      setEmail("");
      setOpen(false);
      router.refresh();
    } catch (err: any) {
      setMsg(err?.message ?? "Gagal mengundang anggota.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-surface border border-border-subtle text-xs font-medium text-ink hover:bg-recessed transition-colors"
      >
        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Undang</span>
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-1.5">
      <label htmlFor={`invite-ws-${workspaceId}`} className="sr-only">
        Email anggota untuk diundang
      </label>
      <Input
        id={`invite-ws-${workspaceId}`}
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="email@domain.com"
        className="h-9 w-[190px] text-xs"
        required
        autoFocus
      />
      <Button type="submit" size="sm" disabled={loading || !email.trim()}>
        {loading ? "..." : "Kirim"}
      </Button>
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          setMsg(null);
        }}
        aria-label="Batal undang anggota"
        className="h-9 w-9 grid place-items-center rounded-lg border border-border-subtle bg-surface hover:bg-recessed text-ink"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {msg && (
        <span role="alert" className="text-xs text-danger font-medium w-full">
          {msg}
        </span>
      )}
    </form>
  );
}
