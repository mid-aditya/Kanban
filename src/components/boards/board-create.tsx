"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createBoard } from "@/lib/actions/boards";

const SOLID_COLORS = ["#0079bf", "#00aecc", "#4bbf6b", "#519839", "#c377e0", "#ffab4a", "#eb5a46", "#344563"];
const UNSPLASH = [
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400",
  "https://images.unsplash.com/photo-1490735891913-40897cdaafd1?w=400",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=400",
  "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400",
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=400",
  "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=400",
];

export function BoardCreate({ workspaces, defaultWorkspaceId }: { workspaces: { id: string; name: string }[]; defaultWorkspaceId?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [workspaceId, setWorkspaceId] = useState(defaultWorkspaceId ?? workspaces[0]?.id ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(UNSPLASH[0]);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !workspaceId) return;
    setLoading(true);
    await createBoard({
      workspaceId,
      title: title.trim(),
      imageThumbUrl: imageUrl ?? undefined,
      imageFullUrl: imageUrl ? imageUrl.replace("w=400", "w=1600") : undefined,
    });
    setTitle(""); setOpen(false); setLoading(false);
    router.refresh();
  }

  if (!workspaces.length) return <p className="text-sm text-[#626f86]">Create a workspace first</p>;
  if (!open) return <Button onClick={() => setOpen(true)} size="sm">Create board</Button>;

  return (
    <form onSubmit={submit} className="bg-white rounded-lg border shadow-sm p-4 space-y-3 w-full max-w-sm">
      <p className="font-semibold text-sm text-[#172b4d]">Create board</p>
      <div className="grid grid-cols-4 gap-2">
        {UNSPLASH.map((u) => (
          <button key={u} type="button" onClick={() => setImageUrl(u)} className={`h-10 rounded-md bg-cover bg-center ring-2 ${imageUrl === u ? "ring-[#0c66e4]" : "ring-transparent"}`} style={{ backgroundImage: `url(${u})` }} />
        ))}
        {SOLID_COLORS.map((c) => (
          <button key={c} type="button" onClick={() => setImageUrl(null)} className={`h-10 rounded-md ring-2 ${imageUrl === null ? "ring-[#0c66e4]" : "ring-transparent"}`} style={{ background: c }} />
        ))}
      </div>
      <Input placeholder="Board title" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)} className="w-full h-9 rounded-md border border-input px-3 text-sm bg-white">
        {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select>
      <div className="flex gap-2">
        <Button type="submit" disabled={loading || !title.trim()} size="sm">{loading ? "..." : "Create"}</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
