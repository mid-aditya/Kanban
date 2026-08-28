"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trello } from "lucide-react";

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
    <div className="min-h-screen bg-[#f1f2f4] flex flex-col items-center justify-center p-4">
      <Link href="/" className="flex items-center gap-2 mb-6 text-[#172b4d]">
        <div className="bg-[#0079bf] p-2 rounded-lg"><Trello className="h-5 w-5 text-white" /></div>
        <span className="font-bold text-xl">Trello Clone</span>
      </Link>
      <div className="w-full max-w-[400px] bg-white rounded-xl shadow-[0_8px_16px_rgba(0,0,0,.08)] p-8">
        <h1 className="text-center font-semibold text-[#172b4d] mb-6">Log in to continue</h1>
        <form onSubmit={onSubmit} className="space-y-3">
          <Input placeholder="Enter email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
          <Input placeholder="Enter password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>{loading ? "Loading..." : "Continue"}</Button>
        </form>
        <Button variant="outline" className="w-full mt-3" onClick={()=>signIn("google", { callbackUrl: "/boards" })}>
          <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="h-4 w-4 mr-2" alt="" />
          Continue with Google
        </Button>
        <p className="text-center text-sm text-[#44546f] mt-6">
          Belum punya akun? <Link href="/register" className="text-[#0c66e4] hover:underline">Daftar</Link>
        </p>
      </div>
    </div>
  );
}
