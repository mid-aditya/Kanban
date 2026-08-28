import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Trello } from "lucide-react";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/boards");

  return (
    <div className="min-h-screen bg-[#f1f2f4] flex flex-col">
      <header className="h-14 bg-[#026aa7] flex items-center px-4 gap-2 text-white">
        <Trello className="h-6 w-6" />
        <span className="font-bold text-lg tracking-tight">Trello Clone</span>
      </header>
      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6">
        <h1 className="text-4xl md:text-5xl font-extrabold text-[#172b4d] max-w-2xl">
          Kelola tugas seperti Trello — 1:1 Clone
        </h1>
        <p className="text-[#44546f] max-w-xl">
          Next.js 15 + Drizzle ORM + PostgreSQL + NextAuth + @hello-pangea/dnd.
          Tahap 1: Schema & Auth siap.
        </p>
        <div className="flex gap-3">
          <Link href="/login"><Button variant="trello" size="lg">Masuk</Button></Link>
          <Link href="/register"><Button variant="outline" size="lg">Daftar</Button></Link>
        </div>
      </main>
    </div>
  );
}
