"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KanbanMark } from "@/components/ui/kanban-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError("Email atau kata sandi tidak cocok. Periksa kembali lalu coba lagi.");
    } else {
      router.push("/boards");
      router.refresh();
    }
  }

  function fillDemo() {
    setEmail("demo@kanban.local");
    setPassword("demo1234");
    setError("");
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
          <h1 className="font-display text-3xl leading-none text-ink">Masuk ke ruang kerja</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Lanjutkan pekerjaan di papan, daftar, dan kartu milikmu.
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-medium text-ink">
                Alamat email
              </label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="nama@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-xs font-medium text-ink">
                Kata sandi
              </label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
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
              {loading ? "Memeriksa akun..." : "Masuk"}
            </Button>
          </form>

          <div className="mt-5 rounded-lg border border-border-subtle bg-recessed/60 p-3 flex items-center justify-between gap-3">
            <div className="text-xs text-ink-muted">
              <p className="font-medium text-ink">Akun demo lokal</p>
              <p className="font-mono text-[11px] mt-0.5">demo@kanban.local / demo1234</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={fillDemo}>
              Isi demo
            </Button>
          </div>

          <p className="text-center text-sm text-ink-muted mt-6">
            Belum punya akun?{" "}
            <Link href="/register" className="font-medium text-ink underline underline-offset-4 hover:text-terracotta">
              Buat akun baru
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
