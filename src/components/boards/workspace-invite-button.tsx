"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inviteWorkspaceMember } from "@/lib/actions/card-extras";

export function WorkspaceInviteButton({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setMsg(null);
    try {
      await inviteWorkspaceMember(workspaceId, email.trim());
      setEmail("");
      setOpen(false);
      setMsg(null);
      router.refresh();
    } catch (err: any) {
      setMsg(err.message ?? "Gagal mengundang");
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="h-7 px-2.5 rounded-full bg-white border border-black/10 text-xs font-medium hover:bg-black/5">
        + Undang
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="flex items-center gap-1.5 bg-white border rounded-full px-1 py-1 shadow-sm">
      <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@contoh.id" className="h-7 w-[160px] border-0 bg-transparent text-xs focus-visible:ring-0" />
      <Button type="submit" size="sm" className="h-7 rounded-full bg-[#0A0A0A] text-white text-xs px-3">Undang</Button>
      <button type="button" onClick={() => setOpen(false)} className="h-7 w-7 grid place-items-center rounded-full hover:bg-black/5 text-xs">×</button>
      {msg && <span className="text-xs text-[#D96B4C] ml-1">{msg}</span>}
    </form>
  );
}
