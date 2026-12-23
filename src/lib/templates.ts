export type CardPriority = "none" | "low" | "medium" | "high" | "urgent";

export type BoardTemplate = {
  id: string;
  name: string;
  category: "Produk" | "Editorial" | "Klien" | "Operasional" | "Pribadi";
  summary: string;
  backgroundColor: string;
  labels: { name: string; color: string }[];
  lists: {
    title: string;
    wipLimit: number | null;
    cards: {
      title: string;
      description?: string;
      priority?: CardPriority;
      labelNames?: string[];
    }[];
  }[];
};

export const BOARD_BACKGROUND_SWATCHES = [
  { name: "Charcoal", value: "#1E1C1A" },
  { name: "Olive Studio", value: "#2C3E35" },
  { name: "Warm Clay", value: "#6E3524" },
  { name: "Deep Slate", value: "#2B3440" },
  { name: "Espresso", value: "#3A2D28" },
  { name: "Stone Ink", value: "#46423D" },
];

export const BOARD_TEMPLATES: BoardTemplate[] = [
  {
    id: "sprint-produk",
    name: "Sprint Produk Mingguan",
    category: "Produk",
    summary: "Alur kerja backlog, pengerjaan dengan batas WIP, review, dan rilis untuk tim produk kecil.",
    backgroundColor: "#2C3E35",
    labels: [
      { name: "Frontend", color: "#B84A2C" },
      { name: "Backend", color: "#2C3E35" },
      { name: "Desain", color: "#8C6239" },
      { name: "Bug", color: "#991B1B" },
    ],
    lists: [
      {
        title: "Backlog",
        wipLimit: null,
        cards: [
          { title: "Tulis spesifikasi fitur filter prioritas", priority: "medium", labelNames: ["Desain"] },
          { title: "Optimasi query indeks board", priority: "low", labelNames: ["Backend"] },
        ],
      },
      {
        title: "Sedang Dikerjakan",
        wipLimit: 3,
        cards: [
          { title: "Bangun tampilan tabel & kalender board", priority: "high", labelNames: ["Frontend"] },
        ],
      },
      {
        title: "Review",
        wipLimit: 2,
        cards: [
          { title: "Audit kontras dark mode", priority: "medium", labelNames: ["Desain", "Frontend"] },
        ],
      },
      {
        title: "Selesai",
        wipLimit: null,
        cards: [
          { title: "Setup autentikasi lokal", priority: "none", labelNames: ["Backend"] },
        ],
      },
    ],
  },
  {
    id: "kalender-editorial",
    name: "Kalender Konten Editorial",
    category: "Editorial",
    summary: "Lacak ide artikel, draf, penyuntingan, hingga jadwal tayang dalam satu papan.",
    backgroundColor: "#3A2D28",
    labels: [
      { name: "Artikel", color: "#2C3E35" },
      { name: "Newsletter", color: "#B84A2C" },
      { name: "Visual", color: "#6B4F3B" },
    ],
    lists: [
      {
        title: "Ide & Riset",
        wipLimit: null,
        cards: [
          { title: "Catatan rilis bulan ini", priority: "medium", labelNames: ["Newsletter"] },
          { title: "Panduan alur kerja tanpa meeting harian", priority: "low", labelNames: ["Artikel"] },
        ],
      },
      {
        title: "Menulis Draf",
        wipLimit: 3,
        cards: [
          { title: "Studi kasus pengelolaan proyek studio", priority: "high", labelNames: ["Artikel"] },
        ],
      },
      {
        title: "Sunting & Visual",
        wipLimit: 2,
        cards: [
          { title: "Siapkan tangkapan layar produk", priority: "medium", labelNames: ["Visual"] },
        ],
      },
      {
        title: "Terbit",
        wipLimit: null,
        cards: [],
      },
    ],
  },
  {
    id: "proyek-klien",
    name: "Proyek Klien & Freelance",
    category: "Klien",
    summary: "Kelola brief, eksekusi, revisi klien, dan serah terima tanpa kehilangan jejak.",
    backgroundColor: "#2B3440",
    labels: [
      { name: "Brief", color: "#46423D" },
      { name: "Revisi", color: "#B84A2C" },
      { name: "Tagihan", color: "#2C3E35" },
    ],
    lists: [
      {
        title: "Brief Masuk",
        wipLimit: null,
        cards: [
          { title: "Konfirmasi ruang lingkup & tenggat", priority: "high", labelNames: ["Brief"] },
        ],
      },
      {
        title: "Produksi",
        wipLimit: 2,
        cards: [
          { title: "Susun halaman utama & sistem warna", priority: "high" },
        ],
      },
      {
        title: "Menunggu Tanggapan Klien",
        wipLimit: null,
        cards: [
          { title: "Kirim pratinjau versi pertama", priority: "medium", labelNames: ["Revisi"] },
        ],
      },
      {
        title: "Disetujui & Lunas",
        wipLimit: null,
        cards: [
          { title: "Kirim berkas final & invoice", priority: "low", labelNames: ["Tagihan"] },
        ],
      },
    ],
  },
  {
    id: "bug-rilis",
    name: "Pelacakan Bug & Rilis",
    category: "Operasional",
    summary: "Pisahkan laporan masuk, reproduksi, perbaikan, dan verifikasi sebelum rilis.",
    backgroundColor: "#6E3524",
    labels: [
      { name: "Kritis", color: "#991B1B" },
      { name: "UI", color: "#B84A2C" },
      { name: "Data", color: "#2C3E35" },
    ],
    lists: [
      {
        title: "Laporan Masuk",
        wipLimit: null,
        cards: [
          { title: "Periksa tampilan tabel di layar sempit", priority: "high", labelNames: ["UI"] },
        ],
      },
      {
        title: "Sedang Diperbaiki",
        wipLimit: 3,
        cards: [
          { title: "Validasi batas ukuran unggahan lampiran", priority: "urgent", labelNames: ["Data", "Kritis"] },
        ],
      },
      {
        title: "Siap Uji",
        wipLimit: null,
        cards: [],
      },
      {
        title: "Terverifikasi",
        wipLimit: null,
        cards: [],
      },
    ],
  },
  {
    id: "rencana-mingguan",
    name: "Rencana Pribadi Mingguan",
    category: "Pribadi",
    summary: "Tiga kolom ringkas untuk menjaga fokus kerja harian tanpa menumpuk daftar tugas.",
    backgroundColor: "#1E1C1A",
    labels: [
      { name: "Fokus", color: "#B84A2C" },
      { name: "Admin", color: "#57534E" },
      { name: "Belajar", color: "#2C3E35" },
    ],
    lists: [
      {
        title: "Minggu Ini",
        wipLimit: null,
        cards: [
          { title: "Rapikan catatan proyek aktif", priority: "medium", labelNames: ["Admin"] },
          { title: "Selesaikan bacaan dokumentasi Drizzle", priority: "low", labelNames: ["Belajar"] },
        ],
      },
      {
        title: "Hari Ini",
        wipLimit: 3,
        cards: [
          { title: "Tentukan tiga prioritas utama hari ini", priority: "high", labelNames: ["Fokus"] },
        ],
      },
      {
        title: "Tuntas",
        wipLimit: null,
        cards: [],
      },
    ],
  },
];
