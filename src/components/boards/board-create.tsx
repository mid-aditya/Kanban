"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createBoard } from "@/lib/actions/boards";

const SOLID_COLORS = ["#0079bf", "#00aecc", "#4bbf6b", "#519839", "#c377e0", "#ffab4a", "#eb5a46", "#344563"];
const UNSPLASH_FALLBACK = [
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400",
  "https://images.unsplash.com/photo-1490735891913-40897cdaafd1?w=400",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=400",
  "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400",
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=400",
  "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=400",
];
type Img = { id: string; thumbUrl: string; fullUrl: string; linkHtml: string; userName: string };

export function BoardCreate({ workspaces, defaultWorkspaceId }: { workspaces: { id: string; name: string }[]; defaultWorkspaceId?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [workspaceId, setWorkspaceId] = useState(defaultWorkspaceId ?? workspaces[0]?.id ?? "");
  const [images, setImages] = useState<Img[]>(UNSPLASH_FALLBACK.map((u, i) => ({ id: String(i), thumbUrl: u, fullUrl: u.replace("w=400", "w=1600"), linkHtml: "https://unsplash.com", userName: "Unsplash" })));
  const [selectedId, setSelectedId] = useState<string | null>(String(0));
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/unsplash?q=${encodeURIComponent(q.trim() || "nature")}`);
        const data = await res.json();
        if (data.images?.length) setImages(data.images);
      } catch {} finally { setSearching(false); }
    }, 450);
    return () => clearTimeout(t);
  }, [q, open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !workspaceId) return;
    setLoading(true);
    const sel = selectedColor ? null : images.find((im) => im.id === selectedId) ?? null;
    await createBoard({
      workspaceId,
      title: title.trim(),
      imageId: sel?.id ?? undefined,
      imageThumbUrl: sel?.thumbUrl ?? undefined,
      imageFullUrl: sel?.fullUrl ?? undefined,
      imageLinkHTML: sel?.linkHtml ?? undefined,
      imageUserName: sel?.userName ?? undefined,
    });
    setTitle(""); setOpen(false); setLoading(false);
    router.refresh();
  }

  if (!workspaces.length) return <p className="text-sm text-[#626f86]">Create a workspace first</p>;
  if (!open) return <Button onClick={() => setOpen(true)} size="sm">Create board</Button>;

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl border shadow-sm p-4 space-y-3 w-full max-w-sm">
      <p className="font-semibold text-sm text-[#172b4d]">Create board</p>
      <Input placeholder="Cari background Unsplash — mis. 'beach', 'minimal'" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 text-xs" />
      {searching && <p className="text-[11px] text-[#626f86]">Memuat Unsplash...</p>}
      <div className="grid grid-cols-3 gap-2">
        {images.slice(0, 9).map((im) => (
          <button key={im.id} type="button" onClick={() => { setSelectedId(im.id); setSelectedColor(null); }} className={`h-14 rounded-xl bg-cover bg-center ring-2 overflow-hidden relative ${selectedId === im.id && !selectedColor ? "ring-[#0c66e4]" : "ring-transparent"}`} style={{ backgroundImage: `url(${im.thumbUrl})` }} title={im.userName} />
        ))}
      </div>
      <div className="grid grid-cols-8 gap-1.5">
        {SOLID_COLORS.map((c) => (
          <button key={c} type="button" onClick={() => { setSelectedColor(c); setSelectedId(null); }} className={`h-8 rounded-full ring-2 ${selectedColor === c ? "ring-[#0c66e4]" : "ring-transparent"}`} style={{ background: c }} title={c} />
        ))}
      </div>
      <p className="text-[11px] text-[#8A8A8A]">{selectedColor ? `Warna solid ${selectedColor}` : images.find((x) => x.id === selectedId)?.userName ? `Foto oleh ${images.find((x) => x.id === selectedId)?.userName} — Unsplash` : "Pilih gambar"}</p>
      <Input placeholder="Board title" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)} className="w-full h-9 rounded-xl border border-black/10 px-3 text-sm bg-white">
        {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select>
      <div className="flex gap-2">
        <Button type="submit" disabled={loading || !title.trim()} size="sm" className="rounded-full">{loading ? "..." : "Create"}</Button>
        <Button type="button" variant="ghost" size="sm" className="rounded-full" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
