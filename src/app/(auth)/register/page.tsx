"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trello } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) setError(data.error ?? "Gagal daftar");
    else router.push("/login");
  }

  return (
    <div className="min-h-screen bg-[#f1f2f4] flex flex-col items-center justify-center p-4">
      <Link href="/" className="flex items-center gap-2 mb-6 text-[#172b4d]">
        <div className="bg-[#0079bf] p-2 rounded-lg"><Trello className="h-5 w-5 text-white" /></div>
        <span className="font-bold text-xl">Trello Clone</span>
      </Link>
      <div className="w-full max-w-[400px] bg-white rounded-xl shadow-[0_8px_16px_rgba(0,0,0,.08)] p-8">
        <h1 className="text-center font-semibold text-[#172b4d] mb-6">Create account</h1>
        <form onSubmit={onSubmit} className="space-y-3">
          <Input placeholder="Full name" value={name} onChange={e=>setName(e.target.value)} required />
          <Input placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
          <Input placeholder="Password (min 6)" type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6} />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>{loading ? "Loading..." : "Create account"}</Button>
        </form>
        <p className="text-center text-sm text-[#44546f] mt-6">
          Sudah punya akun? <Link href="/login" className="text-[#0c66e4] hover:underline">Masuk</Link>
        </p>
      </div>
    </div>
  );
}
