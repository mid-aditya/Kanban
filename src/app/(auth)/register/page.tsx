"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KanbanMark } from "@/components/ui/kanban-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      setLoading(false);
      if (!res.ok) {
        setError(data.error ?? "Gagal membuat akun. Periksa kembali isian kamu.");
      } else {
        router.push("/login");
      }
    } catch {
      setLoading(false);
      setError("Koneksi terputus. Coba kirim ulang.");
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header className="max-w-[1160px] w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 min-h-[44px]">
          <KanbanMark />
          <span className="font-mono text-xs tracking-[0.14em] font-medium">KANBAN</span>
        </Link>
        <ThemeToggle showLabel />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[420px] rounded-xl border border-border-subtle bg-surface p-6 sm:p-8 shadow-sm">
          <h1 className="font-display text-3xl leading-none text-ink">Buat akun baru</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Daftar untuk mulai membuat workspace dan papan proyekmu sendiri.
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="register-name" className="block text-xs font-medium text-ink">
                Nama lengkap
              </label>
              <Input
                id="register-name"
                type="text"
                autoComplete="name"
                placeholder="Nama kamu"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-email" className="block text-xs font-medium text-ink">
                Alamat email
              </label>
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="nama@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-password" className="block text-xs font-medium text-ink">
                Kata sandi
              </label>
              <Input
                id="register-password"
                type="password"
                autoComplete="new-password"
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-danger/40 bg-danger-bg px-3 py-2 text-xs text-danger font-medium"
              >
                {error}
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full min-h-[44px]">
              {loading ? "Membuat akun..." : "Buat akun"}
            </Button>
          </form>

          <p className="text-center text-sm text-ink-muted mt-6">
            Sudah punya akun?{" "}
            <Link href="/login" className="font-medium text-ink underline underline-offset-4 hover:text-terracotta">
              Masuk
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
