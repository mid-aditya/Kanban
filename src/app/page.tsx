import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/boards");

  return (
    <div className="min-h-screen bg-[#FCFCF9] text-[#0A0A0A] selection:bg-[#E8B44A]/30">
      {/* ── NAV ── */}
      <nav className="sticky top-0 z-40 bg-[#FCFCF9]/80 backdrop-blur-md border-b border-[#0A0A0A]/[0.08]">
        <div className="max-w-[1160px] mx-auto px-6 h-[64px] flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-[8px] bg-[#0A0A0A] flex items-center justify-center">
              <div className="grid grid-cols-2 gap-[3px]">
                <span className="h-[9px] w-[9px] rounded-[3px] bg-[#E8B44A]" />
                <span className="h-[9px] w-[9px] rounded-[3px] bg-white" />
                <span className="h-[9px] w-[9px] rounded-[3px] bg-white/60" />
                <span className="h-[9px] w-[9px] rounded-[3px] bg-[#D96B4C]" />
              </div>
            </div>
            <span className="font-mono text-[11px] tracking-[0.18em] font-medium">KANBAN</span>
            <span className="hidden sm:inline h-4 w-px bg-[#0A0A0A]/10" />
            <span className="hidden sm:inline font-mono text-[11px] tracking-[0.08em] text-[#6B6B6B]">WORKSHOP NO. 01</span>
          </Link>

          <div className="hidden md:flex items-center gap-7 font-mono text-[12px] tracking-[0.06em] text-[#6B6B6B]">
            <a href="#cara" className="hover:text-[#0A0A0A] transition">CARA KERJA</a>
            <a href="#fitur" className="hover:text-[#0A0A0A] transition">FITUR</a>
            <a href="#harga" className="hover:text-[#0A0A0A] transition">HARGA</a>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden sm:inline-flex h-9 px-4 items-center justify-center rounded-full border border-[#0A0A0A]/15 bg-white text-[13px] font-medium hover:bg-[#0A0A0A] hover:text-white hover:border-[#0A0A0A] transition"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="h-9 px-5 inline-flex items-center justify-center rounded-full bg-[#0A0A0A] text-white text-[13px] font-medium hover:bg-[#1A1A1A] transition"
            >
              Coba gratis
            </Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <header className="max-w-[1160px] mx-auto px-6 pt-10 md:pt-14 pb-10">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-8 items-start">
          {/* Copy */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#0A0A0A]/10 bg-white px-3 py-1.5">
              <span className="h-2 w-2 rounded-full bg-[#1A3A2F] animate-pulse" />
              <span className="font-mono text-[11px] tracking-[0.14em] text-[#1A3A2F]">PAPAN → DAFTAR → KARTU — SEMUA KELIATAN</span>
            </div>

            <h1 className="font-display text-[42px] md:text-[64px] leading-[0.88] tracking-[-0.03em] mt-6">
              Papan kerja
              <br />
              <span className="relative inline-block">
                yang keliatan.
                <span className="absolute -bottom-2 left-0 right-0 h-[8px] bg-[#E8B44A]/40 -rotate-[0.6deg]" />
              </span>
            </h1>

            <p className="mt-6 text-[17px] md:text-[18px] leading-7 text-[#3A3A3A] max-w-[48ch] font-sans">
              Bukan todo list yang tenggelam. Susun kerja di papan, geser kartu antar daftar, cek progress tanpa meeting. Dibuat untuk tim yang mau <em className="not-italic bg-[#E8B44A]/25 px-1">beres — bukan sibuk</em>.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="h-[44px] px-7 inline-flex items-center justify-center rounded-full bg-[#0A0A0A] text-white text-[14px] font-medium hover:bg-[#1A1A1A] transition"
              >
                Mulai papan pertama →
              </Link>
              <Link
                href="/login"
                className="h-[44px] px-7 inline-flex items-center justify-center rounded-full border border-[#0A0A0A]/15 bg-white text-[14px] font-medium hover:bg-[#0A0A0A] hover:text-white hover:border-[#0A0A0A] transition"
              >
                Lihat demo
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 font-mono text-[11px] tracking-[0.08em] text-[#6B6B6B]">
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1A3A2F]" /> Tanpa kartu kredit
              </span>
              <span className="h-3 w-px bg-[#0A0A0A]/10" />
              <span>Data di file lokal — tanpa Docker</span>
              <span className="h-3 w-px bg-[#0A0A0A]/10 hidden sm:inline" />
              <span className="hidden sm:inline">PGlite • Next.js 15 • Drizzle</span>
            </div>

            {/* mini trust - workshop style */}
            <div className="mt-10 grid grid-cols-3 gap-0 border border-[#0A0A0A]/10 rounded-2xl overflow-hidden bg-white max-w-[520px]">
              {[
                { k: "Waktu setup", v: "< 2 menit" },
                { k: "Reorder", v: "drag presisi" },
                { k: "Offline-first", v: "file .db" },
              ].map((s) => (
                <div key={s.k} className="px-4 py-3.5 border-r last:border-r-0 border-[#0A0A0A]/10">
                  <div className="font-mono text-[10px] tracking-[0.12em] text-[#8A8A8A]">{s.k.toUpperCase()}</div>
                  <div className="font-mono text-[13px] font-medium tracking-tight mt-1">{s.v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Board preview - the signature */}
          <div className="relative lg:sticky lg:top-[88px]">
            {/* paper stack shadow */}
            <div className="absolute inset-0 translate-x-[10px] translate-y-[10px] rounded-[20px] bg-[#E8E6E1] -z-10 hidden md:block" />
            <div className="absolute inset-0 translate-x-[5px] translate-y-[5px] rounded-[20px] bg-[#E8E6E1]/70 -z-10 hidden md:block" />

            <div className="rounded-[20px] border border-[#0A0A0A]/10 bg-white overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.08)]">
              {/* board bar */}
              <div className="h-11 flex items-center justify-between px-4 border-b border-[#0A0A0A]/10 bg-[#FCFCF9]">
                <div className="flex items-center gap-2">
                  <span className="h-7 w-7 rounded-lg bg-[#1A3A2F] grid place-items-center text-white font-mono text-[11px]">K</span>
                  <span className="font-mono text-[12px] tracking-[0.06em] font-medium">RILIS v2.4</span>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#8A8A8A]">• 3 daftar • 7 kartu</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-6 w-6 rounded-full bg-[#E8B44A] border-2 border-white shadow-sm" />
                  <span className="h-6 w-6 rounded-full bg-[#D96B4C] border-2 border-white shadow-sm -ml-1.5" />
                  <span className="hidden sm:inline ml-2 font-mono text-[11px] text-[#8A8A8A]">Galih + 2</span>
                </div>
              </div>

              {/* columns */}
              <div className="p-3 grid grid-cols-3 gap-3 bg-[#F1F0EB] min-h-[340px]">
                {[
                  {
                    title: "DAFTAR",
                    count: 3,
                    cards: [
                      { t: "Sitemap & wireframe", labels: ["#1A3A2F", "#E8B44A"], due: "28 Agu", done: "2/3" },
                      { t: "Copy landing — no AI slop", labels: ["#D96B4C"], due: "30 Agu", tone: "clay" },
                      { t: "Audit aksesibilitas", labels: [], due: "" },
                    ],
                  },
                  {
                    title: "DIKERJAIN",
                    count: 2,
                    cards: [
                      { t: "Board drag & drop presisi", labels: ["#1A3A2F"], due: "Hari ini", progress: 60 },
                      { t: "Card modal — checklist & komentar", labels: ["#E8B44A", "#D96B4C"], due: "" },
                    ],
                  },
                  {
                    title: "SELESAI",
                    count: 2,
                    cards: [
                      { t: "Auth + PGlite lokal", labels: ["#1A3A2F"], check: "✓ Selesai" },
                      { t: "Rebrand → Kanban", labels: [], check: "✓ Selesai" },
                    ],
                  },
                ].map((col) => (
                  <div key={col.title} className="rounded-xl bg-[#FCFCF9] border border-[#0A0A0A]/10 p-2.5 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-[0.14em] font-medium text-[#0A0A0A]">{col.title}</span>
                      <span className="h-5 min-w-5 px-1 grid place-items-center rounded-full bg-[#0A0A0A] text-white font-mono text-[10px]">{col.count}</span>
                    </div>

                    {col.cards.map((c: any, i: number) => (
                      <div
                        key={c.t}
                        className="rounded-[10px] bg-white border border-[#0A0A0A]/10 p-3 shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                        style={{ transform: `rotate(${i === 1 ? "-0.6deg" : i === 0 ? "0.4deg" : "0deg"})` }}
                      >
                        {c.labels?.length > 0 && (
                          <div className="flex gap-1 mb-2">
                            {c.labels.map((cl: string) => (
                              <span key={cl} className="h-[6px] w-9 rounded-full" style={{ background: cl }} />
                            ))}
                          </div>
                        )}
                        <div className="text-[13px] leading-[18px] font-medium text-[#0A0A0A]">{c.t}</div>
                        {(c.due || c.done || c.check || c.progress !== undefined) && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                            {c.due && (
                              <span className={`px-1.5 py-1 rounded-md border ${c.due === "Hari ini" ? "bg-[#D96B4C] text-white border-[#D96B4C]" : "bg-white border-[#0A0A0A]/10 text-[#3A3A3A]"}`}>
                                {c.due}
                              </span>
                            )}
                            {c.done && <span className="px-1.5 py-1 rounded-md bg-[#E8E6E1] text-[#3A3A3A]">{c.done}</span>}
                            {c.check && <span className="px-1.5 py-1 rounded-md bg-[#1A3A2F] text-white">{c.check}</span>}
                            {c.progress !== undefined && (
                              <span className="flex items-center gap-1.5">
                                <span className="h-1.5 w-16 rounded-full bg-[#E8E6E1] overflow-hidden inline-block">
                                  <span className="block h-full bg-[#1A3A2F]" style={{ width: `${c.progress}%` }} />
                                </span>
                                {c.progress}%
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}

                    <button className="mt-1 h-8 rounded-lg border border-dashed border-[#0A0A0A]/15 bg-white/60 font-mono text-[11px] tracking-[0.06em] text-[#6B6B6B] hover:bg-white hover:border-[#0A0A0A]/25 transition">
                      + Tambah kartu
                    </button>
                  </div>
                ))}
              </div>

              <div className="h-9 flex items-center justify-between px-4 bg-white border-t border-[#0A0A0A]/10">
                <span className="font-mono text-[10px] tracking-[0.12em] text-[#8A8A8A]">DISERET — LEPAS — BERES • FILTER: LABEL & KATA KUNCI</span>
                <span className="hidden sm:inline font-mono text-[10px] tracking-[0.12em] text-[#8A8A8A]">PGLITE • FILE LOKAL</span>
              </div>
            </div>

            {/* tape */}
            <div className="hidden md:block absolute -top-3 left-1/2 -translate-x-1/2 h-5 w-[92px] rounded-sm bg-[#E8B44A]/70 rotate-[-1deg] shadow-sm backdrop-blur" />
          </div>
        </div>
      </header>

      {/* ── CARA KERJA ── */}
      <section id="cara" className="border-t border-[#0A0A0A]/10 bg-white">
        <div className="max-w-[1160px] mx-auto px-6 py-12 md:py-16">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-display text-[28px] md:text-[36px] tracking-[-0.02em] leading-none">Tiga langkah. Tidak ada keempat.</h2>
            <span className="font-mono text-[11px] tracking-[0.14em] text-[#8A8A8A]">WORKFLOW → HASIL</span>
          </div>

          <div className="mt-8 grid md:grid-cols-3 gap-4">
            {[
              {
                cap: "CAP-01",
                title: "Taruh semua di papan",
                desc: "Buat workspace, bikin papan. Satu papan = satu tujuan. Background dari Unsplash atau warna solid — biar bedain konteks sekilas.",
                note: "Papan • Latar • Visibilitas",
              },
              {
                cap: "CAP-02",
                title: "Gerakin kartu, bukan janji",
                desc: "Daftar untuk status, kartu untuk tugas. Seret antar daftar dengan presisi. Posisi pakai float — tidak perlu reindex.",
                note: "Drag List & Card • Reorder",
              },
              {
                cap: "CAP-03",
                title: "Detail yang nutup kerjaan",
                desc: "Klik kartu: deskripsi, label, checklist dengan progress, tanggal & cover, komentar + aktivitas. Semua yang perlu untuk beres.",
                note: "Label • Checklist • Komentar",
              },
            ].map((s) => (
              <div key={s.cap} className="rounded-2xl border border-[#0A0A0A]/10 bg-[#FCFCF9] p-6">
                <div className="font-mono text-[11px] tracking-[0.14em] text-[#8A8A8A]">{s.cap}</div>
                <h3 className="mt-3 font-display text-[20px] leading-none tracking-[-0.01em]">{s.title}</h3>
                <p className="mt-3 text-[14px] leading-6 text-[#3A3A3A]">{s.desc}</p>
                <div className="mt-5 inline-flex rounded-full bg-[#0A0A0A] px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] text-white">{s.note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FITUR ── */}
      <section id="fitur" className="border-t border-[#0A0A0A]/10 bg-[#0A0A0A] text-white">
        <div className="max-w-[1160px] mx-auto px-6 py-12 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-[28px] md:text-[38px] leading-[0.9] tracking-[-0.02em]">
              Dibuat seperti
              <br />
              <span className="text-[#E8B44A]">papan beneran.</span>
            </h2>
            <p className="max-w-[42ch] text-[14px] leading-6 text-white/70">
              Tidak ada dashboard penuh chart. Hanya papan, daftar, kartu — dan detail yang kamu butuh saat mau menutup tugas.
            </p>
          </div>

          <div className="mt-8 grid md:grid-cols-12 gap-4">
            <div className="md:col-span-7 rounded-2xl bg-white text-[#0A0A0A] p-6 md:p-7 border border-white/10">
              <div className="font-mono text-[11px] tracking-[0.14em] text-[#8A8A8A]">FITUR INTI • PRESISI TRELLO</div>
              <div className="mt-4 grid sm:grid-cols-2 gap-6">
                {[
                  { t: "Drag & drop halus", d: "Geser daftar horizontal. Geser kartu antar daftar atau dalam daftar yang sama." },
                  { t: "Filter yang kepakai", d: "Cari kartu by judul, label, atau kata kunci — langsung di papan." },
                  { t: "Cover & label", d: "Tandai prioritas dengan warna. Cover bikin kartu penting keliatan duluan." },
                  { t: "Checklist ber-progress", d: "Pecah tugas, centang satu-satu. Progress bar jujur — bukan hiasan." },
                  { t: "Tanggal & selesai", d: "Due date + toggle selesai. Lewat due? Badge merah, tidak pura-pura." },
                  { t: "Komentar & aktivitas", d: "Diskusi nempel di kartu. Log aktivitas catat siapa mindahin apa." },
                ].map((f) => (
                  <div key={f.t}>
                    <div className="font-medium text-[14px] leading-none">{f.t}</div>
                    <div className="mt-1.5 text-[13px] leading-5 text-[#5A5A5A]">{f.d}</div>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="rounded-full bg-[#E8B44A] px-3 py-1.5 text-[#0A0A0A] font-medium">PGLite — file lokal</span>
                <span className="rounded-full border border-[#0A0A0A]/10 bg-[#FCFCF9] px-3 py-1.5">Drizzle ORM</span>
                <span className="rounded-full border border-[#0A0A0A]/10 bg-[#FCFCF9] px-3 py-1.5">NextAuth</span>
              </div>
            </div>

            <div className="md:col-span-5 rounded-2xl border border-white/10 bg-[#1A1A1A] p-6">
              <div className="font-mono text-[11px] tracking-[0.14em] text-white/50">UNTUK SIAPA</div>
              <ul className="mt-4 space-y-3 text-[14px] leading-6 text-white/85">
                <li className="flex gap-3">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#E8B44A] shrink-0" /> Tim produk kecil yang benci update status tiap hari.
                </li>
                <li className="flex gap-3">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#E8B44A] shrink-0" /> Freelancer yang kelola banyak klien di satu tempat.
                </li>
                <li className="flex gap-3">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#E8B44A] shrink-0" /> Siapa pun yang mau kerja keliatan — bukan kerja keliatan sibuk.
                </li>
              </ul>

              <div className="mt-6 rounded-xl bg-[#E8B44A] p-4 text-[#0A0A0A]">
                <div className="font-mono text-[11px] tracking-[0.12em]">MULAI SEKARANG</div>
                <div className="mt-1 font-display text-[18px] leading-none">Papan pertamamu — 30 detik.</div>
                <Link
                  href="/register"
                  className="mt-3 inline-flex h-9 px-4 items-center justify-center rounded-full bg-[#0A0A0A] text-white text-[13px] font-medium hover:bg-black transition"
                >
                  Buat akun — gratis
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HARGA teaser ── */}
      <section id="harga" className="border-t border-[#0A0A0A]/10 bg-[#FCFCF9]">
        <div className="max-w-[1160px] mx-auto px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="font-mono text-[11px] tracking-[0.14em] text-[#8A8A8A]">HARGA • JUJUR</div>
            <h3 className="mt-2 font-display text-[22px] leading-none tracking-[-0.01em]">Gratis untuk mulai. Bayar kalau timmu tumbuh.</h3>
            <p className="mt-2 text-[14px] leading-6 text-[#5A5A5A] max-w-[54ch]">Semua fitur papan — workspace, board, list, kartu, label, checklist, komentar — sudah ada. Tanpa batas artifisial di versi awal.</p>
          </div>
          <div className="shrink-0 rounded-2xl border border-[#0A0A0A]/10 bg-white px-6 py-5 min-w-[240px]">
            <div className="font-mono text-[11px] tracking-[0.12em] text-[#8A8A8A]">MULAI</div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="font-display text-[36px] leading-none">Rp 0</span>
              <span className="font-mono text-[12px] text-[#6B6B6B]">/ selamanya untuk personal</span>
            </div>
            <Link href="/register" className="mt-4 inline-flex h-9 w-full items-center justify-center rounded-full bg-[#0A0A0A] text-white text-[13px] font-medium hover:bg-black transition">
              Buat akun
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-[#0A0A0A]/10 bg-white">
        <div className="max-w-[1160px] mx-auto px-6 h-[64px] flex items-center justify-between gap-4 font-mono text-[11px] tracking-[0.08em] text-[#8A8A8A]">
          <span>© 2026 KANBAN — Papan kerja yang keliatan. Dibuat tanpa AI slop.</span>
          <span className="hidden sm:inline">PGLite • Next.js • Drizzle • NextAuth</span>
        </div>
      </footer>
    </div>
  );
}
