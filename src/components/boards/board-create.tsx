"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { createBoard } from "@/lib/actions/boards";
import { BOARD_BACKGROUND_SWATCHES } from "@/lib/templates";

const UNSPLASH_BACKGROUNDS = [
  { label: "Pantai tenang", url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400" },
  { label: "Pegunungan kabut", url: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=400" },
  { label: "Hutan teduh", url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400" },
  { label: "Lembah senja", url: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=400" },
];

export function BoardCreate({
  workspaces,
  defaultWorkspaceId,
}: {
  workspaces: { id: string; name: string }[];
  defaultWorkspaceId?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [workspaceId, setWorkspaceId] = useState(defaultWorkspaceId ?? workspaces[0]?.id ?? "");
  const [bgMode, setBgMode] = useState<"color" | "image">("color");
  const [color, setColor] = useState(BOARD_BACKGROUND_SWATCHES[1].value);
  const [imageUrl, setImageUrl] = useState<string>(UNSPLASH_BACKGROUNDS[0].url);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !workspaceId) return;
    setLoading(true);
    setError(null);
    try {
      const board = await createBoard({
        workspaceId,
        title: title.trim(),
        backgroundColor: bgMode === "color" ? color : null,
        imageThumbUrl: bgMode === "image" ? imageUrl : undefined,
        imageFullUrl: bgMode === "image" ? imageUrl.replace("w=400", "w=1600") : undefined,
      });
      setTitle("");
      setOpen(false);
      setLoading(false);
      router.push(`/b/${board.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err?.message ?? "Gagal membuat papan.");
      setLoading(false);
    }
  }

  if (!workspaces.length) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setWorkspaceId(defaultWorkspaceId ?? workspaces[0]?.id ?? "");
          setError(null);
          setOpen(true);
        }}
        className="h-[124px] rounded-xl border border-dashed border-border-strong/70 bg-surface/70 hover:bg-recessed/70 text-ink flex flex-col items-center justify-center gap-1.5 transition-colors p-4"
      >
        <Plus className="h-5 w-5 text-terracotta" aria-hidden="true" />
        <span className="text-sm font-medium">Buat papan baru</span>
      </button>

      <Dialog open={open} onOpenChangeAction={setOpen} ariaLabel="Buat papan baru">
        <DialogContent className="max-w-md mx-auto" onCloseAction={() => setOpen(false)}>
          <DialogHeader>
            <h2 className="font-display text-2xl text-ink">Buat papan baru</h2>
            <p className="text-xs text-ink-muted mt-1">Pilih latar studio dan beri judul papan.</p>
          </DialogHeader>

          <form onSubmit={submit} className="p-5 space-y-4">
            {/* Preview header */}
            <div
              className="h-24 rounded-lg border border-border-subtle relative overflow-hidden flex items-end p-3 text-white"
              style={
                bgMode === "image"
                  ? { backgroundImage: `url(${imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
                  : { backgroundColor: color }
              }
            >
              {bgMode === "image" && <div className="absolute inset-0 bg-black/45" />}
              <span className="relative text-sm font-semibold truncate">
                {title.trim() || "Judul papan baru"}
              </span>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-ink">Warna solid</span>
              <div className="grid grid-cols-6 gap-2">
                {BOARD_BACKGROUND_SWATCHES.map((swatch) => {
                  const selected = bgMode === "color" && color === swatch.value;
                  return (
                    <button
                      key={swatch.value}
                      type="button"
                      aria-label={`Pilih warna ${swatch.name}`}
                      aria-pressed={selected}
                      onClick={() => {
                        setBgMode("color");
                        setColor(swatch.value);
                      }}
                      className={`h-9 rounded-lg border transition-transform ${
                        selected ? "ring-2 ring-terracotta ring-offset-2 ring-offset-surface" : "border-border-subtle"
                      }`}
                      style={{ backgroundColor: swatch.value }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-ink">Foto latar (opsional)</span>
              <div className="grid grid-cols-4 gap-2">
                {UNSPLASH_BACKGROUNDS.map((bg) => {
                  const selected = bgMode === "image" && imageUrl === bg.url;
                  return (
                    <button
                      key={bg.url}
                      type="button"
                      aria-label={`Pilih foto ${bg.label}`}
                      aria-pressed={selected}
                      onClick={() => {
                        setBgMode("image");
                        setImageUrl(bg.url);
                      }}
                      className={`h-12 rounded-lg bg-cover bg-center border ${
                        selected ? "ring-2 ring-terracotta ring-offset-2 ring-offset-surface" : "border-border-subtle"
                      }`}
                      style={{ backgroundImage: `url(${bg.url})` }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-board-title" className="block text-xs font-medium text-ink">
                Judul papan
              </label>
              <Input
                id="create-board-title"
                placeholder="Contoh: Rilis Q2"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-board-ws" className="block text-xs font-medium text-ink">
                Workspace
              </label>
              <select
                id="create-board-ws"
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                className="w-full h-10 rounded-lg border border-border-strong/50 bg-surface px-3 text-sm text-ink"
              >
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <div role="alert" className="rounded-lg bg-danger-bg text-danger px-3 py-2 text-xs font-medium">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={loading || !title.trim()}>
                {loading ? "Membuat..." : "Buat papan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
