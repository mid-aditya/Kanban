import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LandingNav } from "@/components/landing/landing-nav";
import { InteractivePreview } from "@/components/landing/interactive-preview";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/boards");

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-terracotta focus:text-terracotta-ink"
      >
        Lewati ke konten utama
      </a>

      <LandingNav />

      <main id="konten-utama">
        {/* Hero: asymmetric split with interactive studio preview */}
        <section className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-16 md:pb-20">
          <div className="grid lg:grid-cols-[0.95fr_1.05fr] gap-10 lg:gap-12 items-start">
            <div className="space-y-6">
              <h1 className="font-display text-[clamp(2.5rem,5.5vw,4.25rem)] leading-[0.95] tracking-[-0.02em] text-ink">
                Papan kerja yang tenang, fokus, dan terukur.
              </h1>

              <p className="text-base sm:text-lg leading-7 text-ink-muted max-w-[46ch]">
                Susun proyek dalam papan, daftar, dan kartu. Beralih antara tampilan Kanban, tabel, dan kalender sesuai kebutuhan kerja, dengan batas WIP dan prioritas yang menjaga ritme tim.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/register"
                  className="min-h-[44px] px-6 inline-flex items-center justify-center rounded-lg bg-terracotta text-terracotta-ink text-sm font-medium hover:bg-terracotta-hover transition-colors"
                >
                  Buat akun gratis
                </Link>
                <Link
                  href="/login"
                  className="min-h-[44px] px-6 inline-flex items-center justify-center rounded-lg border border-border-strong/60 bg-surface text-ink text-sm font-medium hover:bg-recessed transition-colors"
                >
                  Masuk ke akun
                </Link>
              </div>

              <dl className="pt-4 border-t border-border-subtle grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">Penyimpanan</dt>
                  <dd className="text-sm font-medium text-ink mt-1">PGlite lokal</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">Tampilan</dt>
                  <dd className="text-sm font-medium text-ink mt-1">Kanban, Tabel, Kalender</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">Akses cepat</dt>
                  <dd className="text-sm font-medium text-ink mt-1">Command Palette (Ctrl+K)</dd>
                </div>
              </dl>
            </div>

            <div className="min-w-0">
              <InteractivePreview />
            </div>
          </div>
        </section>

        {/* Workflow: horizontal editorial strip (RHYTHM 2 variation) */}
        <section id="alur" className="border-t border-border-subtle bg-surface">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-12 md:py-16">
            <div className="max-w-xl">
              <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-tight text-ink">
                Dari ide mentah hingga selesai, tanpa pindah alat.
              </h2>
            </div>

            <ol className="mt-10 grid md:grid-cols-3 gap-8 md:gap-10">
              <li className="border-t-2 border-ink pt-4 space-y-2">
                <span className="font-mono text-xs text-terracotta font-medium">01</span>
                <h3 className="text-base font-semibold text-ink">Mulai dari kosong atau template</h3>
                <p className="text-sm leading-6 text-ink-muted">
                  Buat workspace untuk tiap tim atau klien. Pilih template sprint produk, kalender editorial, atau susun kolom sendiri.
                </p>
              </li>
              <li className="border-t-2 border-border-strong pt-4 space-y-2">
                <span className="font-mono text-xs text-terracotta font-medium">02</span>
                <h3 className="text-base font-semibold text-ink">Kendalikan beban kerja</h3>
                <p className="text-sm leading-6 text-ink-muted">
                  Pasang batas WIP pada kolom aktif dan tandai prioritas kartu. Kolom memberi sinyal jelas saat antrean kerja mulai menumpuk.
                </p>
              </li>
              <li className="border-t-2 border-border-strong pt-4 space-y-2">
                <span className="font-mono text-xs text-terracotta font-medium">03</span>
                <h3 className="text-base font-semibold text-ink">Tutup tugas dengan konteks utuh</h3>
                <p className="text-sm leading-6 text-ink-muted">
                  Simpan deskripsi Markdown, checklist ber-progress, tanggal jatuh tempo, lampiran berkas, dan komentar langsung di dalam kartu.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* Capabilities: asymmetric 2-column editorial layout */}
        <section id="kemampuan" className="border-t border-border-subtle bg-canvas">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-12 md:py-16">
            <div className="grid lg:grid-cols-[0.85fr_1.15fr] gap-10 lg:gap-14 items-start">
              <div className="space-y-4">
                <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-tight text-ink">
                  Dirancang untuk dipakai bekerja berjam-jam.
                </h2>
                <p className="text-sm sm:text-base leading-6 text-ink-muted">
                  Setiap kontrol bisa dijangkau dengan keyboard. Mode terang dan gelap dirancang dengan rasio kontras WCAG AA agar mata tidak cepat lelah.
                </p>
              </div>

              <div className="divide-y divide-border-subtle border-y border-border-subtle">
                {[
                  {
                    title: "Multi-view dalam satu papan",
                    desc: "Beralih antara papan Kanban (drag and drop), daftar Tabel untuk penyortiran cepat, dan Kalender bulanan untuk memantau tenggat.",
                  },
                  {
                    title: "Batas WIP & level prioritas",
                    desc: "Atur batas kartu per daftar dan tandai tingkat urgensi kartu (Rendah, Sedang, Tinggi, Mendesak) dengan filter instan.",
                  },
                  {
                    title: "Navigasi keyboard & Command Palette",
                    desc: "Tekan Ctrl+K dari halaman mana saja untuk berpindah papan, mencari kartu lintas workspace, atau mengganti tema.",
                  },
                  {
                    title: "Kolaborasi anggota & arsip rapi",
                    desc: "Undang anggota ke workspace atau papan, tugaskan kartu, edit atau hapus komentar, dan arsipkan kartu maupun daftar lama.",
                  },
                ].map((item) => (
                  <div key={item.title} className="py-5 grid sm:grid-cols-[200px_1fr] gap-2 sm:gap-6">
                    <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                    <p className="text-sm leading-6 text-ink-muted">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Architecture & Direct Entry */}
        <section id="arsitektur" className="border-t border-border-subtle bg-surface">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-12 md:py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight text-ink">
                Data milikmu, berjalan lokal tanpa Docker.
              </h2>
              <p className="text-sm leading-6 text-ink-muted">
                Dibangun di atas Next.js App Router, Drizzle ORM, dan PGlite yang menyimpan basis data Postgres langsung di folder lokal. Siap dipindahkan ke Postgres hosted kapan pun timmu berkembang.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/register"
                className="min-h-[44px] px-6 inline-flex items-center justify-center rounded-lg bg-terracotta text-terracotta-ink text-sm font-medium hover:bg-terracotta-hover transition-colors"
              >
                Buat akun sekarang
              </Link>
              <Link
                href="/login"
                className="min-h-[44px] px-5 inline-flex items-center justify-center rounded-lg border border-border-strong/60 bg-canvas text-ink text-sm font-medium hover:bg-recessed transition-colors"
              >
                Masuk
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border-subtle bg-canvas">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-muted">
          <span className="font-mono">KANBAN STUDIO</span>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#alur" className="hover:text-ink py-1">Alur kerja</a>
            <a href="#kemampuan" className="hover:text-ink py-1">Kemampuan</a>
            <Link href="/login" className="hover:text-ink py-1">Masuk</Link>
            <Link href="/register" className="hover:text-ink py-1">Daftar</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
