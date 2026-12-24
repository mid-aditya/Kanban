# Kanban Studio Desktop (Pure Rust + Iced)

Aplikasi desktop operasional internal untuk tim beranggotakan 16 sampai 20 orang. Menggabungkan papan tugas Kanban per project, absensi harian, pengajuan cuti/WFH/sakit (dengan kalender tanggal merah Indonesia dan kuota 12 hari/tahun), reimburse, rekap HRD + ekspor CSV, serta dashboard KPI nyata.

> Versi web Next.js + PGlite sebelumnya tersimpan utuh di branch `web` (`git checkout web`).

## Stack
- **Pure Rust + Iced 0.13**: antarmuka native ringan dengan tema **Tactile Studio** (mode terang & gelap, kontras WCAG AA).
- **SQLite Lokal (`rusqlite` bundled)**: langsung jalan tanpa install database atau server; file tersimpan otomatis di `data/kanban_studio.db`.
- **Siap Migrasi ke Supabase & Google Drive**:
  - Abstraksi `DataRepository` di [src/db/mod.rs](src/db/mod.rs).
  - Skema PostgreSQL + kebijakan Row Level Security (RLS) lengkap di [supabase/001_schema_and_rls.sql](supabase/001_schema_and_rls.sql).
  - Konfigurasi Supabase & Google OAuth 2.0 Desktop PKCE + Google Drive lampiran di [src/db/supabase_sync.rs](src/db/supabase_sync.rs) dan [.env.example](.env.example).

## Daftar Anggota & Peran Default (16 Orang)
- **Bos**: Restu
- **Manajemen (setara Bos)**: Rizal, Chandra, Yoan
- **HRD (rekap & pembayaran reimburse)**: Dini
- **PM & Support**: Faizal, Qiqi, Wanda
- **Programmer**: Galih, Fatur, Raihan, Sandy, Arya, Elang, Aji, Dadan

## Fitur Utama
1. **Workspace Per Project & Papan Tugas (Kanban / Tabel / Kalender)**
   - Penanggung Jawab (PIC) project dapat dijabat oleh Bos, Manajemen, atau PM/Support.
   - Batas WIP per kolom dengan peringatan otomatis, prioritas kartu (`Tanpa`, `Rendah`, `Sedang`, `Tinggi`, `Mendesak`), pencarian & filter, checklist, komentar, dan tautan lampiran Google Drive.
2. **Absensi Harian**
   - Check-in (WFO, WFH, Kunjungan Klien) & Check-out dengan status kehadiran seluruh tim hari ini dan riwayat bulanan.
3. **Pengajuan Cuti / WFH / Sakit**
   - Kalender tanggal merah nasional Indonesia (2025 sampai 2027) otomatis dilewati saat menghitung hari kerja.
   - Kuota cuti tahunan maksimal **12 hari kerja per orang per tahun** (WFH dan Sakit tidak memotong kuota cuti).
   - Persetujuan oleh Bos, Manajemen, atau PIC project terkait.
4. **Reimburse**
   - Pengajuan klaim kategori operasional/project dengan tautan bukti nota Google Drive, approval Bos/Manajemen/PIC, dan status Dibayar oleh HRD/Bos/Manajemen.
5. **Rekap HRD & Ekspor CSV**
   - Ringkasan bulanan seluruh karyawan (WFO/WFH/Klien, sisa cuti 12 hari, izin WFH, sakit, reimburse disetujui/dibayar) + ekspor ke `exports/rekap-hrd-YYYY-MM.csv`.
6. **Dashboard KPI**
   - Dihitung langsung dari data nyata: progres selesai per project, tugas terlambat, daftar over-WIP, ketepatan tenggat per anggota, dan kehadiran.

## Menjalankan di Windows

```powershell
rustup run stable-x86_64-pc-windows-msvc cargo test
rustup run stable-x86_64-pc-windows-msvc cargo run
```

Untuk build binary ringan siap distribusi (native Windows tanpa DLL MinGW):

```powershell
rustup run stable-x86_64-pc-windows-msvc cargo build --release
```

File executable tersedia di `target/release/kanban-studio.exe`.
