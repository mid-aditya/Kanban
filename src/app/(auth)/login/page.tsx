"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function KanbanMark() {
  return (
    <div className="h-9 w-9 rounded-[10px] bg-[#0A0A0A] flex items-center justify-center">
      <div className="grid grid-cols-2 gap-[3px]">
        <span className="h-[10px] w-[10px] rounded-[3px] bg-[#E8B44A]" />
        <span className="h-[10px] w-[10px] rounded-[3px] bg-white" />
        <span className="h-[10px] w-[10px] rounded-[3px] bg-white/60" />
        <span className="h-[10px] w-[10px] rounded-[3px] bg-[#D96B4C]" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) setError("Email atau password salah");
    else router.push("/boards");
  }

  return (
    <div className="min-h-screen bg-[#FCFCF9] flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <Link href="/" className="flex items-center gap-3 mb-8">
          <KanbanMark />
          <span className="font-mono text-[11px] tracking-[0.18em] font-medium">KANBAN</span>
        </Link>

        <div className="w-full max-w-[400px] rounded-[20px] border border-[#0A0A0A]/10 bg-white p-7 md:p-8 shadow-[0_12px_32px_rgba(0,0,0,0.06)]">
          <h1 className="font-display text-[22px] leading-none tracking-[-0.01em]">Masuk ke Kanban</h1>
          <p className="mt-1.5 text-[13px] leading-5 text-[#6B6B6B]">Papan, daftar, kartu — semua keliatan.</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-3">
            <Input placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required className="h-11 rounded-xl bg-[#FCFCF9] border-[#0A0A0A]/10" />
            <Input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required className="h-11 rounded-xl bg-[#FCFCF9] border-[#0A0A0A]/10" />
            {error && <p className="text-sm text-[#D96B4C]">{error}</p>}
            <Button type="submit" disabled={loading} className="w-full h-11 rounded-full bg-[#0A0A0A] hover:bg-black text-white">
              {loading ? "Masuk..." : "Masuk"}
            </Button>
          </form>

          <button
            onClick={()=>signIn("google", { callbackUrl: "/boards" })}
            className="mt-3 w-full h-11 rounded-full border border-[#0A0A0A]/10 bg-white inline-flex items-center justify-center gap-2 text-[13px] font-medium hover:bg-[#FCFCF9] transition"
          >
            <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="h-4 w-4" alt="" />
            Lanjut dengan Google
          </button>

          <p className="text-center text-[13px] text-[#6B6B6B] mt-6">
            Belum punya akun? <Link href="/register" className="font-medium text-[#0A0A0A] underline underline-offset-4">Daftar</Link>
          </p>
        </div>

        <p className="mt-6 font-mono text-[11px] tracking-[0.08em] text-[#8A8A8A]">PGLite • file lokal • tanpa Docker</p>
      </div>
    </div>
  );
}
