"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { createWorkspace } from "@/lib/actions/workspaces";

export function WorkspaceCreate() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("name", name.trim());
      fd.set("description", desc.trim());
      await createWorkspace(fd);
      setName("");
      setDesc("");
      setOpen(false);
      setLoading(false);
      router.refresh();
    } catch (err: any) {
      setError(err?.message ?? "Gagal membuat workspace.");
      setLoading(false);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} className="gap-1.5">
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>Workspace baru</span>
      </Button>

      <Dialog open={open} onOpenChangeAction={setOpen} ariaLabel="Buat workspace baru">
        <DialogContent className="max-w-md mx-auto" onCloseAction={() => setOpen(false)}>
          <DialogHeader>
            <h2 className="font-display text-2xl text-ink">Buat workspace baru</h2>
            <p className="text-xs text-ink-muted mt-1">
              Kelompokkan papan dan anggota tim dalam satu ruang kerja.
            </p>
          </DialogHeader>
          <form onSubmit={submit} className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="ws-name-input" className="block text-xs font-medium text-ink">
                Nama workspace
              </label>
              <Input
                id="ws-name-input"
                placeholder="Contoh: Tim Produk"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ws-desc-input" className="block text-xs font-medium text-ink">
                Deskripsi (opsional)
              </label>
              <Textarea
                id="ws-desc-input"
                placeholder="Tujuan atau cakupan proyek workspace ini"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                rows={3}
              />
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
              <Button type="submit" disabled={loading || name.trim().length < 2}>
                {loading ? "Membuat..." : "Buat workspace"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
