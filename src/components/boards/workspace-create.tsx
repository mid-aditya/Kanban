"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createWorkspace } from "@/lib/actions/workspaces";

export function WorkspaceCreate() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    const fd = new FormData();
    fd.set("name", name);
    fd.set("description", desc);
    await createWorkspace(fd);
    setName(""); setDesc(""); setOpen(false); setLoading(false);
    router.refresh();
  }

  if (!open) return <Button variant="outline" size="sm" onClick={() => setOpen(true)}>+ Create workspace</Button>;
  return (
    <form onSubmit={submit} className="bg-white rounded-lg border shadow-sm p-4 space-y-2">
      <Input placeholder="Workspace name" value={name} onChange={e=>setName(e.target.value)} required />
      <Input placeholder="Description (optional)" value={desc} onChange={e=>setDesc(e.target.value)} />
      <div className="flex gap-2">
        <Button type="submit" disabled={loading} size="sm">{loading ? "..." : "Create"}</Button>
        <Button type="button" variant="ghost" size="sm" onClick={()=>setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
