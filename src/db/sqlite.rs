use std::fs;
use std::path::{Path, PathBuf};

use chrono::{Datelike, Local, NaiveDate, NaiveDateTime};
use rusqlite::{params, Connection};
use uuid::Uuid;

use crate::db::DataRepository;
use crate::domain::holidays::{count_working_days, ANNUAL_LEAVE_MAX_DAYS};
use crate::domain::models::*;

pub struct SqliteRepository {
    db_path: PathBuf,
}

impl SqliteRepository {
    pub fn open<P: AsRef<Path>>(path: P) -> Result<Self, String> {
        let db_path = path.as_ref().to_path_buf();
        if let Some(parent) = db_path.parent() {
            if !parent.as_os_str().is_empty() {
                fs::create_dir_all(parent).map_err(|e| format!("Gagal membuat folder DB: {e}"))?;
            }
        }
        let repo = Self { db_path };
        repo.init_schema()?;
        repo.seed_if_empty()?;
        Ok(repo)
    }

    pub fn db_path(&self) -> &Path {
        &self.db_path
    }

    fn conn(&self) -> Result<Connection, String> {
        let conn = Connection::open(&self.db_path)
            .map_err(|e| format!("Gagal membuka SQLite: {e}"))?;
        conn.pragma_update(None, "foreign_keys", "ON")
            .map_err(|e| format!("Gagal set foreign_keys: {e}"))?;
        conn.pragma_update(None, "journal_mode", "WAL")
            .map_err(|e| format!("Gagal set WAL: {e}"))?;
        Ok(conn)
    }

    fn init_schema(&self) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                role TEXT NOT NULL,
                annual_leave_quota INTEGER NOT NULL DEFAULT 12
            );

            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                pic_user_id TEXT NOT NULL REFERENCES users(id),
                accent_hex TEXT NOT NULL DEFAULT '#2C3E35',
                is_archived INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS project_members (
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                PRIMARY KEY (project_id, user_id)
            );

            CREATE TABLE IF NOT EXISTS task_lists (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                position INTEGER NOT NULL,
                wip_limit INTEGER
            );

            CREATE TABLE IF NOT EXISTS task_cards (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                list_id TEXT NOT NULL REFERENCES task_lists(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                priority TEXT NOT NULL DEFAULT 'none',
                assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
                due_date TEXT,
                is_completed INTEGER NOT NULL DEFAULT 0,
                completed_at TEXT,
                label TEXT NOT NULL DEFAULT '',
                attachment_url TEXT NOT NULL DEFAULT '',
                position INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS checklist_items (
                id TEXT PRIMARY KEY,
                card_id TEXT NOT NULL REFERENCES task_cards(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                is_done INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS card_comments (
                id TEXT PRIMARY KEY,
                card_id TEXT NOT NULL REFERENCES task_cards(id) ON DELETE CASCADE,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                body TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS attendance_records (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                date TEXT NOT NULL,
                work_mode TEXT NOT NULL,
                check_in TEXT NOT NULL,
                check_out TEXT,
                note TEXT NOT NULL DEFAULT '',
                UNIQUE(user_id, date)
            );

            CREATE TABLE IF NOT EXISTS leave_requests (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
                leave_type TEXT NOT NULL,
                start_date TEXT NOT NULL,
                end_date TEXT NOT NULL,
                working_days INTEGER NOT NULL,
                reason TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                decided_by TEXT REFERENCES users(id) ON DELETE SET NULL,
                decision_note TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS reimburse_requests (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
                category TEXT NOT NULL,
                amount_idr INTEGER NOT NULL,
                expense_date TEXT NOT NULL,
                description TEXT NOT NULL,
                receipt_url TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'pending',
                decided_by TEXT REFERENCES users(id) ON DELETE SET NULL,
                created_at TEXT NOT NULL
            );
            "#,
        )
        .map_err(|e| format!("Gagal inisialisasi skema SQLite: {e}"))?;
        Ok(())
    }

    fn seed_if_empty(&self) -> Result<(), String> {
        let conn = self.conn()?;
        let count: i64 = conn
            .query_row("SELECT COUNT(*) FROM users", [], |r| r.get(0))
            .map_err(|e| format!("Gagal cek seed users: {e}"))?;
        if count > 0 {
            return Ok(());
        }

        // 16 anggota perusahaan sesuai struktur tim
        let roster: &[(&str, &str, &str, Role)] = &[
            ("u-restu", "Restu", "restu@company.local", Role::Boss),
            ("u-rizal", "Rizal", "rizal@company.local", Role::Management),
            ("u-chandra", "Chandra", "chandra@company.local", Role::Management),
            ("u-yoan", "Yoan", "yoan@company.local", Role::Management),
            ("u-dini", "Dini", "dini@company.local", Role::Hrd),
            ("u-faizal", "Faizal", "faizal@company.local", Role::PmSupport),
            ("u-qiqi", "Qiqi", "qiqi@company.local", Role::PmSupport),
            ("u-wanda", "Wanda", "wanda@company.local", Role::PmSupport),
            ("u-galih", "Galih", "galih@company.local", Role::Programmer),
            ("u-fatur", "Fatur", "fatur@company.local", Role::Programmer),
            ("u-raihan", "Raihan", "raihan@company.local", Role::Programmer),
            ("u-sandy", "Sandy", "sandy@company.local", Role::Programmer),
            ("u-arya", "Arya", "arya@company.local", Role::Programmer),
            ("u-elang", "Elang", "elang@company.local", Role::Programmer),
            ("u-aji", "Aji", "aji@company.local", Role::Programmer),
            ("u-dadan", "Dadan", "dadan@company.local", Role::Programmer),
        ];

        for &(id, name, email, role) in roster {
            conn.execute(
                "INSERT INTO users (id, name, email, role, annual_leave_quota) VALUES (?1, ?2, ?3, ?4, ?5)",
                params![id, name, email, role.as_str(), ANNUAL_LEAVE_MAX_DAYS],
            )
            .map_err(|e| format!("Gagal seed user {name}: {e}"))?;
        }

        // 3 Project Workspace dengan variasi Penanggung Jawab (PM, Manajemen, Bos)
        let projects: &[(&str, &str, &str, &str, &str, &[&str])] = &[
            (
                "proj-erp",
                "Portal ERP Internal",
                "Modul operasional, inventaris, dan pelaporan internal perusahaan.",
                "u-faizal", // PIC: PM & Support
                "#2C3E35",
                &["u-faizal", "u-wanda", "u-galih", "u-fatur", "u-raihan", "u-restu"],
            ),
            (
                "proj-mobile",
                "Aplikasi Mobile Klien",
                "Pengembangan aplikasi Android/iOS untuk klien ritel dan integrasi pembayaran.",
                "u-rizal", // PIC: Manajemen
                "#6E3524",
                &["u-rizal", "u-qiqi", "u-sandy", "u-arya", "u-elang", "u-chandra"],
            ),
            (
                "proj-infra",
                "Infrastruktur & Rilis Q4",
                "Audit keamanan, CI/CD, migrasi Supabase, dan penyimpanan lampiran Google Drive.",
                "u-restu", // PIC: Bos
                "#2B3440",
                &["u-restu", "u-yoan", "u-chandra", "u-faizal", "u-aji", "u-dadan", "u-galih"],
            ),
        ];

        for &(pid, name, desc, pic, accent, members) in projects {
            conn.execute(
                "INSERT INTO projects (id, name, description, pic_user_id, accent_hex, is_archived) VALUES (?1, ?2, ?3, ?4, ?5, 0)",
                params![pid, name, desc, pic, accent],
            )
            .map_err(|e| format!("Gagal seed project {name}: {e}"))?;

            for &mid in members {
                conn.execute(
                    "INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?1, ?2)",
                    params![pid, mid],
                )
                .map_err(|e| format!("Gagal seed member {mid}: {e}"))?;
            }

            let lists = [
                (format!("{pid}-backlog"), "Antrean", 1000, None),
                (format!("{pid}-doing"), "Dikerjakan", 2000, Some(3)),
                (format!("{pid}-review"), "Review", 3000, Some(2)),
                (format!("{pid}-done"), "Selesai", 4000, None),
            ];
            for (lid, ltitle, pos, wip) in lists {
                conn.execute(
                    "INSERT INTO task_lists (id, project_id, title, position, wip_limit) VALUES (?1, ?2, ?3, ?4, ?5)",
                    params![lid, pid, ltitle, pos, wip],
                )
                .map_err(|e| format!("Gagal seed list {ltitle}: {e}"))?;
            }
        }

        let today = Local::now().date_naive();
        let d_plus = |days: i64| (today + chrono::Duration::days(days)).format("%Y-%m-%d").to_string();
        let d_minus = |days: i64| (today - chrono::Duration::days(days)).format("%Y-%m-%d").to_string();
        let now_dt = Local::now().naive_local().format("%Y-%m-%d %H:%M:%S").to_string();

        // Starter cards
        let starter_cards: &[(&str, &str, &str, &str, &str, Priority, &str, Option<String>, bool, &str)] = &[
            (
                "c-1", "proj-erp", "proj-erp-doing",
                "Migrasi API autentikasi ke Google OAuth",
                "Pastikan login akun kantor otomatis memetakan peran user.",
                Priority::Urgent, "u-galih", Some(d_plus(1)), false, "Backend",
            ),
            (
                "c-2", "proj-erp", "proj-erp-doing",
                "Halaman rekap absensi dan ekspor CSV",
                "Susun kolom WFO, WFH, sisa cuti 12 hari, dan total reimburse untuk Dini.",
                Priority::High, "u-fatur", Some(d_plus(2)), false, "Frontend",
            ),
            (
                "c-3", "proj-erp", "proj-erp-review",
                "Validasi perhitungan hari kerja cuti melewati tanggal merah",
                "Cek libur nasional 2025 sampai 2027 dan akhir pekan.",
                Priority::High, "u-raihan", Some(d_minus(1)), false, "QA",
            ),
            (
                "c-4", "proj-erp", "proj-erp-backlog",
                "Dokumentasi onboarding support klien",
                "Siapkan panduan tanggap tiket prioritas tinggi.",
                Priority::Medium, "u-wanda", Some(d_plus(5)), false, "Support",
            ),
            (
                "c-5", "proj-erp", "proj-erp-done",
                "Desain sistem warna Tactile Studio light & dark",
                "Semua rasio kontras lolos WCAG AA.",
                Priority::Medium, "u-galih", Some(d_minus(2)), true, "Desain",
            ),
            (
                "c-6", "proj-mobile", "proj-mobile-doing",
                "Integrasi notifikasi push pesanan",
                "Kirim notifikasi saat status pesanan berubah.",
                Priority::High, "u-sandy", Some(d_plus(3)), false, "Mobile",
            ),
            (
                "c-7", "proj-mobile", "proj-mobile-backlog",
                "Optimasi cache offline katalog produk",
                "Simpan daftar item di SQLite lokal perangkat.",
                Priority::Medium, "u-arya", Some(d_plus(6)), false, "Mobile",
            ),
            (
                "c-8", "proj-mobile", "proj-mobile-done",
                "Rilis build beta ke tim QA internal",
                "Sudah diuji oleh Qiqi dan Rizal.",
                Priority::Low, "u-elang", Some(d_minus(1)), true, "Rilis",
            ),
            (
                "c-9", "proj-infra", "proj-infra-doing",
                "Tulis kebijakan RLS Supabase untuk 4 peran",
                "Pastikan Bos/Manajemen dapat memantau semua project dan PIC dapat approve cuti.",
                Priority::Urgent, "u-aji", Some(d_plus(2)), false, "Keamanan",
            ),
            (
                "c-10", "proj-infra", "proj-infra-review",
                "Pengujian backup harian SQLite ke Google Drive",
                "Verifikasi hasil snapshot dan folder lampiran.",
                Priority::High, "u-dadan", Some(d_plus(1)), false, "Infra",
            ),
        ];

        for (idx, &(cid, pid, lid, title, desc, prio, assignee, ref due, done, label)) in starter_cards.iter().enumerate() {
            let comp_at = if done { Some(now_dt.clone()) } else { None };
            conn.execute(
                "INSERT INTO task_cards (id, project_id, list_id, title, description, priority, assignee_id, due_date, is_completed, completed_at, label, attachment_url, position)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, '', ?12)",
                params![
                    cid, pid, lid, title, desc, prio.as_str(), assignee, due,
                    if done { 1 } else { 0 }, comp_at, label, ((idx + 1) * 1000) as i32
                ],
            )
            .map_err(|e| format!("Gagal seed card {cid}: {e}"))?;
        }

        // Starter checklist & comment
        conn.execute(
            "INSERT INTO checklist_items (id, card_id, title, is_done) VALUES ('chk-1', 'c-1', 'Buat OAuth Client ID Desktop', 1)",
            [],
        ).ok();
        conn.execute(
            "INSERT INTO checklist_items (id, card_id, title, is_done) VALUES ('chk-2', 'c-1', 'Simpan token di Windows Credential Manager', 0)",
            [],
        ).ok();
        conn.execute(
            "INSERT INTO card_comments (id, card_id, user_id, body, created_at) VALUES ('cm-1', 'c-1', 'u-faizal', 'Prioritaskan dulu agar tim bisa login tanpa password manual.', ?1)",
            params![now_dt],
        ).ok();

        // Starter absensi hari ini
        let today_str = today.format("%Y-%m-%d").to_string();
        let attendance_seeds: &[(&str, &str, WorkMode, &str, Option<&str>, &str)] = &[
            ("att-1", "u-restu", WorkMode::Wfo, "08:45", None, "Review progres Q4"),
            ("att-2", "u-rizal", WorkMode::Wfo, "08:50", None, "Koordinasi proyek mobile"),
            ("att-3", "u-dini", WorkMode::Wfo, "08:30", None, "Rekap absensi & reimburse"),
            ("att-4", "u-faizal", WorkMode::Wfo, "08:55", None, "Sprint standup ERP"),
            ("att-5", "u-galih", WorkMode::Wfh, "09:00", None, "Pengembangan aplikasi desktop Rust"),
            ("att-6", "u-fatur", WorkMode::Wfo, "08:58", None, "Modul ekspor CSV"),
            ("att-7", "u-sandy", WorkMode::OnSiteClient, "09:10", None, "Demo aplikasi ke klien"),
        ];
        for (aid, uid, mode, cin, cout, note) in attendance_seeds {
            conn.execute(
                "INSERT INTO attendance_records (id, user_id, date, work_mode, check_in, check_out, note) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![aid, uid, today_str, mode.as_str(), cin, cout, note],
            ).ok();
        }

        // Starter pengajuan cuti / WFH / sakit
        let yr = today.year();
        conn.execute(
            "INSERT INTO leave_requests (id, user_id, project_id, leave_type, start_date, end_date, working_days, reason, status, decided_by, decision_note, created_at)
             VALUES ('lv-1', 'u-galih', 'proj-erp', 'cuti', ?1, ?2, 2, 'Keperluan keluarga di luar kota', 'approved', 'u-faizal', 'Disetujui, pastikan handoff tugas selesai.', ?3)",
            params![format!("{yr}-08-13"), format!("{yr}-08-14"), now_dt],
        ).ok();
        conn.execute(
            "INSERT INTO leave_requests (id, user_id, project_id, leave_type, start_date, end_date, working_days, reason, status, decided_by, decision_note, created_at)
             VALUES ('lv-2', 'u-raihan', 'proj-erp', 'wfh', ?1, ?1, 1, 'Menunggu teknisi internet di rumah', 'pending', NULL, '', ?2)",
            params![d_plus(2), now_dt],
        ).ok();
        conn.execute(
            "INSERT INTO leave_requests (id, user_id, project_id, leave_type, start_date, end_date, working_days, reason, status, decided_by, decision_note, created_at)
             VALUES ('lv-3', 'u-arya', 'proj-mobile', 'sakit', ?1, ?1, 1, 'Demam dan istirahat sesuai surat dokter', 'pending', NULL, '', ?2)",
            params![today_str, now_dt],
        ).ok();

        // Starter reimburse
        conn.execute(
            "INSERT INTO reimburse_requests (id, user_id, project_id, category, amount_idr, expense_date, description, receipt_url, status, decided_by, created_at)
             VALUES ('rb-1', 'u-sandy', 'proj-mobile', 'transport', 185000, ?1, 'Transportasi kunjungan demo klien', 'https://drive.google.com/file/d/contoh-nota-1', 'approved', 'u-rizal', ?2)",
            params![today_str, now_dt],
        ).ok();
        conn.execute(
            "INSERT INTO reimburse_requests (id, user_id, project_id, category, amount_idr, expense_date, description, receipt_url, status, decided_by, created_at)
             VALUES ('rb-2', 'u-aji', 'proj-infra', 'software', 320000, ?1, 'Perpanjangan domain pengujian staging', 'https://drive.google.com/file/d/contoh-nota-2', 'pending', NULL, ?2)",
            params![today_str, now_dt],
        ).ok();

        Ok(())
    }

    pub fn compute_project_kpis(&self) -> Result<Vec<ProjectKpi>, String> {
        let users = self.list_users()?;
        let projects = self.list_projects()?;
        let today = Local::now().date_naive();
        let mut out = Vec::new();

        for p in projects {
            let lists = self.list_task_lists(&p.id)?;
            let cards = self.list_cards(&p.id)?;
            let pic_name = users
                .iter()
                .find(|u| u.id == p.pic_user_id)
                .map(|u| u.name.clone())
                .unwrap_or_else(|| "Tidak diketahui".to_string());

            let total_cards = cards.len();
            let completed_cards = cards.iter().filter(|c| c.is_completed).count();
            let overdue_cards = cards
                .iter()
                .filter(|c| !c.is_completed && c.due_date.map(|d| d < today).unwrap_or(false))
                .count();
            let over_wip_lists = lists
                .iter()
                .filter(|l| {
                    if let Some(limit) = l.wip_limit {
                        let c_in_list = cards.iter().filter(|c| c.list_id == l.id).count() as i32;
                        c_in_list > limit
                    } else {
                        false
                    }
                })
                .count();

            out.push(ProjectKpi {
                project_id: p.id,
                project_name: p.name,
                pic_name,
                total_cards,
                completed_cards,
                overdue_cards,
                over_wip_lists,
            });
        }
        Ok(out)
    }

    pub fn compute_member_kpis(&self, year: i32, month: u32) -> Result<Vec<MemberKpi>, String> {
        let users = self.list_users()?;
        let cards = self.list_all_cards()?;
        let attendance = self.list_attendance(year, month)?;
        let today = Local::now().date_naive();

        let mut out = Vec::new();
        for u in users {
            let my_cards: Vec<&TaskCard> = cards
                .iter()
                .filter(|c| c.assignee_id.as_deref() == Some(u.id.as_str()))
                .collect();
            let assigned_cards = my_cards.len();
            let completed_cards = my_cards.iter().filter(|c| c.is_completed).count();
            let on_time_completed = my_cards
                .iter()
                .filter(|c| {
                    if !c.is_completed {
                        return false;
                    }
                    match (c.due_date, c.completed_at) {
                        (Some(due), Some(comp)) => comp.date() <= due,
                        (None, _) => true,
                        (Some(_), None) => true,
                    }
                })
                .count();
            let overdue_cards = my_cards
                .iter()
                .filter(|c| !c.is_completed && c.due_date.map(|d| d < today).unwrap_or(false))
                .count();
            let attendance_days_month = attendance.iter().filter(|a| a.user_id == u.id).count();
            let used = self.annual_leave_used(&u.id, year)?;
            let remaining = (u.annual_leave_quota - used).max(0);

            out.push(MemberKpi {
                user_id: u.id,
                name: u.name,
                role: u.role,
                assigned_cards,
                completed_cards,
                on_time_completed,
                overdue_cards,
                attendance_days_month,
                annual_leave_used: used,
                annual_leave_remaining: remaining,
            });
        }
        Ok(out)
    }

    pub fn compute_hrd_recap(&self, year: i32, month: u32) -> Result<Vec<HrdRecapRow>, String> {
        let users = self.list_users()?;
        let attendance = self.list_attendance(year, month)?;
        let leaves = self.list_leave_requests(year)?;
        let reimburses = self.list_reimburse_requests()?;

        let mut rows = Vec::new();
        for u in users {
            let my_att: Vec<&AttendanceRecord> =
                attendance.iter().filter(|a| a.user_id == u.id).collect();
            let wfo_days = my_att.iter().filter(|a| a.work_mode == WorkMode::Wfo).count();
            let wfh_days = my_att.iter().filter(|a| a.work_mode == WorkMode::Wfh).count();
            let client_days = my_att
                .iter()
                .filter(|a| a.work_mode == WorkMode::OnSiteClient)
                .count();

            let my_leaves: Vec<&LeaveRequest> = leaves
                .iter()
                .filter(|l| l.user_id == u.id && l.status == ApprovalStatus::Approved)
                .collect();
            let annual_leave_used: i32 = my_leaves
                .iter()
                .filter(|l| l.leave_type == LeaveType::AnnualLeave)
                .map(|l| l.working_days)
                .sum();
            let approved_wfh_days: i32 = my_leaves
                .iter()
                .filter(|l| l.leave_type == LeaveType::Wfh && l.start_date.month() == month)
                .map(|l| l.working_days)
                .sum();
            let approved_sick_days: i32 = my_leaves
                .iter()
                .filter(|l| l.leave_type == LeaveType::Sick && l.start_date.month() == month)
                .map(|l| l.working_days)
                .sum();

            let my_rb: Vec<&ReimburseRequest> = reimburses
                .iter()
                .filter(|r| {
                    r.user_id == u.id
                        && r.expense_date.year() == year
                        && r.expense_date.month() == month
                })
                .collect();
            let reimburse_approved_idr: i64 = my_rb
                .iter()
                .filter(|r| r.status == ApprovalStatus::Approved)
                .map(|r| r.amount_idr)
                .sum();
            let reimburse_paid_idr: i64 = my_rb
                .iter()
                .filter(|r| r.status == ApprovalStatus::Paid)
                .map(|r| r.amount_idr)
                .sum();

            rows.push(HrdRecapRow {
                user_id: u.id,
                name: u.name,
                role: u.role,
                wfo_days,
                wfh_days,
                client_days,
                annual_leave_used,
                annual_leave_remaining: (u.annual_leave_quota - annual_leave_used).max(0),
                approved_wfh_days,
                approved_sick_days,
                reimburse_approved_idr,
                reimburse_paid_idr,
            });
        }
        Ok(rows)
    }

    pub fn export_hrd_recap_csv(&self, year: i32, month: u32) -> Result<PathBuf, String> {
        let rows = self.compute_hrd_recap(year, month)?;
        let export_dir = PathBuf::from("exports");
        fs::create_dir_all(&export_dir).map_err(|e| format!("Gagal membuat folder exports: {e}"))?;
        let filename = format!("rekap-hrd-{year}-{month:02}.csv");
        let full_path = export_dir.join(filename);

        let mut csv = String::from(
            "Nama,Peran,Hadir_WFO,Hadir_WFH,Hadir_Klien,Cuti_Terpakai_Tahun,Sisa_Cuti_12Hari,Izin_WFH_Bulan,Sakit_Bulan,Reimburse_Disetujui_IDR,Reimburse_Dibayar_IDR\n",
        );
        for r in rows {
            csv.push_str(&format!(
                "\"{}\",\"{}\",{},{},{},{},{},{},{},{},{}\n",
                r.name.replace('"', "\"\""),
                r.role.label(),
                r.wfo_days,
                r.wfh_days,
                r.client_days,
                r.annual_leave_used,
                r.annual_leave_remaining,
                r.approved_wfh_days,
                r.approved_sick_days,
                r.reimburse_approved_idr,
                r.reimburse_paid_idr,
            ));
        }

        fs::write(&full_path, csv).map_err(|e| format!("Gagal menulis CSV: {e}"))?;
        Ok(full_path)
    }
}

impl DataRepository for SqliteRepository {
    fn list_users(&self) -> Result<Vec<User>, String> {
        let conn = self.conn()?;
        let mut stmt = conn
            .prepare("SELECT id, name, email, role, annual_leave_quota FROM users ORDER BY rowid ASC")
            .map_err(|e| format!("Query users gagal: {e}"))?;
        let rows = stmt
            .query_map([], |r| {
                let role_str: String = r.get(3)?;
                Ok(User {
                    id: r.get(0)?,
                    name: r.get(1)?,
                    email: r.get(2)?,
                    role: Role::from_str(&role_str),
                    annual_leave_quota: r.get(4)?,
                })
            })
            .map_err(|e| format!("Baca users gagal: {e}"))?;
        rows.collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Parse users gagal: {e}"))
    }

    fn list_projects(&self) -> Result<Vec<Project>, String> {
        let conn = self.conn()?;
        let mut stmt = conn
            .prepare("SELECT id, name, description, pic_user_id, accent_hex, is_archived FROM projects ORDER BY rowid ASC")
            .map_err(|e| format!("Query projects gagal: {e}"))?;
        let mut projects: Vec<Project> = stmt
            .query_map([], |r| {
                let archived: i32 = r.get(5)?;
                Ok(Project {
                    id: r.get(0)?,
                    name: r.get(1)?,
                    description: r.get(2)?,
                    pic_user_id: r.get(3)?,
                    accent_hex: r.get(4)?,
                    is_archived: archived != 0,
                    member_ids: Vec::new(),
                })
            })
            .map_err(|e| format!("Baca projects gagal: {e}"))?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Parse projects gagal: {e}"))?;

        for p in &mut projects {
            let mut mstmt = conn
                .prepare("SELECT user_id FROM project_members WHERE project_id = ?1")
                .map_err(|e| format!("Query members gagal: {e}"))?;
            let mids = mstmt
                .query_map(params![p.id], |r| r.get::<_, String>(0))
                .map_err(|e| format!("Baca members gagal: {e}"))?
                .collect::<Result<Vec<_>, _>>()
                .map_err(|e| format!("Parse members gagal: {e}"))?;
            p.member_ids = mids;
        }
        Ok(projects)
    }

    fn create_project(
        &self,
        name: &str,
        description: &str,
        pic_user_id: &str,
        accent_hex: &str,
        member_ids: &[String],
    ) -> Result<Project, String> {
        let clean = name.trim();
        if clean.is_empty() {
            return Err("Nama project tidak boleh kosong.".to_string());
        }
        let conn = self.conn()?;
        let id = format!("proj-{}", &Uuid::new_v4().to_string()[..8]);
        conn.execute(
            "INSERT INTO projects (id, name, description, pic_user_id, accent_hex, is_archived) VALUES (?1, ?2, ?3, ?4, ?5, 0)",
            params![id, clean, description.trim(), pic_user_id, accent_hex],
        )
        .map_err(|e| format!("Gagal membuat project: {e}"))?;

        let mut final_members = member_ids.to_vec();
        if !final_members.iter().any(|m| m == pic_user_id) {
            final_members.push(pic_user_id.to_string());
        }
        for mid in &final_members {
            conn.execute(
                "INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?1, ?2)",
                params![id, mid],
            )
            .map_err(|e| format!("Gagal tambah anggota project: {e}"))?;
        }

        // Buat 4 kolom standar otomatis
        let defaults = [
            ("Antrean", 1000, None),
            ("Dikerjakan", 2000, Some(3)),
            ("Review", 3000, Some(2)),
            ("Selesai", 4000, None),
        ];
        for (ltitle, pos, wip) in defaults {
            let lid = format!("list-{}", &Uuid::new_v4().to_string()[..8]);
            conn.execute(
                "INSERT INTO task_lists (id, project_id, title, position, wip_limit) VALUES (?1, ?2, ?3, ?4, ?5)",
                params![lid, id, ltitle, pos, wip],
            )
            .map_err(|e| format!("Gagal buat daftar default: {e}"))?;
        }

        Ok(Project {
            id,
            name: clean.to_string(),
            description: description.trim().to_string(),
            pic_user_id: pic_user_id.to_string(),
            accent_hex: accent_hex.to_string(),
            is_archived: false,
            member_ids: final_members,
        })
    }

    fn list_task_lists(&self, project_id: &str) -> Result<Vec<TaskList>, String> {
        let conn = self.conn()?;
        let mut stmt = conn
            .prepare("SELECT id, project_id, title, position, wip_limit FROM task_lists WHERE project_id = ?1 ORDER BY position ASC")
            .map_err(|e| format!("Query lists gagal: {e}"))?;
        let rows = stmt
            .query_map(params![project_id], |r| {
                Ok(TaskList {
                    id: r.get(0)?,
                    project_id: r.get(1)?,
                    title: r.get(2)?,
                    position: r.get(3)?,
                    wip_limit: r.get(4)?,
                })
            })
            .map_err(|e| format!("Baca lists gagal: {e}"))?;
        rows.collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Parse lists gagal: {e}"))
    }

    fn create_task_list(
        &self,
        project_id: &str,
        title: &str,
        wip_limit: Option<i32>,
    ) -> Result<TaskList, String> {
        let clean = title.trim();
        if clean.is_empty() {
            return Err("Judul daftar tidak boleh kosong.".to_string());
        }
        let conn = self.conn()?;
        let max_pos: i32 = conn
            .query_row(
                "SELECT COALESCE(MAX(position), 0) FROM task_lists WHERE project_id = ?1",
                params![project_id],
                |r| r.get(0),
            )
            .unwrap_or(0);
        let id = format!("list-{}", &Uuid::new_v4().to_string()[..8]);
        let pos = max_pos + 1000;
        conn.execute(
            "INSERT INTO task_lists (id, project_id, title, position, wip_limit) VALUES (?1, ?2, ?3, ?4, ?5)",
            params![id, project_id, clean, pos, wip_limit],
        )
        .map_err(|e| format!("Gagal tambah daftar: {e}"))?;
        Ok(TaskList {
            id,
            project_id: project_id.to_string(),
            title: clean.to_string(),
            position: pos,
            wip_limit,
        })
    }

    fn update_list_wip(&self, list_id: &str, wip_limit: Option<i32>) -> Result<(), String> {
        if let Some(v) = wip_limit {
            if !(1..=100).contains(&v) {
                return Err("Batas WIP harus antara 1 sampai 100.".to_string());
            }
        }
        let conn = self.conn()?;
        conn.execute(
            "UPDATE task_lists SET wip_limit = ?1 WHERE id = ?2",
            params![wip_limit, list_id],
        )
        .map_err(|e| format!("Gagal ubah batas WIP: {e}"))?;
        Ok(())
    }

    fn list_cards(&self, project_id: &str) -> Result<Vec<TaskCard>, String> {
        let conn = self.conn()?;
        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, list_id, title, description, priority, assignee_id, due_date, is_completed, completed_at, label, attachment_url, position
                 FROM task_cards WHERE project_id = ?1 ORDER BY position ASC",
            )
            .map_err(|e| format!("Query cards gagal: {e}"))?;
        let mut cards = stmt
            .query_map(params![project_id], map_card_row)
            .map_err(|e| format!("Baca cards gagal: {e}"))?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Parse cards gagal: {e}"))?;

        attach_card_children(&conn, &mut cards)?;
        Ok(cards)
    }

    fn list_all_cards(&self) -> Result<Vec<TaskCard>, String> {
        let conn = self.conn()?;
        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, list_id, title, description, priority, assignee_id, due_date, is_completed, completed_at, label, attachment_url, position
                 FROM task_cards ORDER BY position ASC",
            )
            .map_err(|e| format!("Query semua cards gagal: {e}"))?;
        let mut cards = stmt
            .query_map([], map_card_row)
            .map_err(|e| format!("Baca semua cards gagal: {e}"))?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Parse semua cards gagal: {e}"))?;

        attach_card_children(&conn, &mut cards)?;
        Ok(cards)
    }

    fn create_card(
        &self,
        project_id: &str,
        list_id: &str,
        title: &str,
        priority: Priority,
        assignee_id: Option<&str>,
        due_date: Option<NaiveDate>,
        label: &str,
    ) -> Result<TaskCard, String> {
        let clean = title.trim();
        if clean.is_empty() {
            return Err("Judul kartu tidak boleh kosong.".to_string());
        }
        let conn = self.conn()?;
        let max_pos: i32 = conn
            .query_row(
                "SELECT COALESCE(MAX(position), 0) FROM task_cards WHERE list_id = ?1",
                params![list_id],
                |r| r.get(0),
            )
            .unwrap_or(0);
        let id = format!("card-{}", &Uuid::new_v4().to_string()[..8]);
        let pos = max_pos + 1000;
        let due_str = due_date.map(|d| d.format("%Y-%m-%d").to_string());
        conn.execute(
            "INSERT INTO task_cards (id, project_id, list_id, title, description, priority, assignee_id, due_date, is_completed, completed_at, label, attachment_url, position)
             VALUES (?1, ?2, ?3, ?4, '', ?5, ?6, ?7, 0, NULL, ?8, '', ?9)",
            params![id, project_id, list_id, clean, priority.as_str(), assignee_id, due_str, label.trim(), pos],
        )
        .map_err(|e| format!("Gagal tambah kartu: {e}"))?;

        Ok(TaskCard {
            id,
            project_id: project_id.to_string(),
            list_id: list_id.to_string(),
            title: clean.to_string(),
            description: String::new(),
            priority,
            assignee_id: assignee_id.map(|s| s.to_string()),
            due_date,
            is_completed: false,
            completed_at: None,
            label: label.trim().to_string(),
            attachment_url: String::new(),
            position: pos,
            checklist: Vec::new(),
            comments: Vec::new(),
        })
    }

    fn update_card(
        &self,
        card_id: &str,
        title: &str,
        description: &str,
        priority: Priority,
        assignee_id: Option<&str>,
        due_date: Option<NaiveDate>,
        label: &str,
        attachment_url: &str,
    ) -> Result<(), String> {
        let clean = title.trim();
        if clean.is_empty() {
            return Err("Judul kartu tidak boleh kosong.".to_string());
        }
        let conn = self.conn()?;
        let due_str = due_date.map(|d| d.format("%Y-%m-%d").to_string());
        conn.execute(
            "UPDATE task_cards SET title = ?1, description = ?2, priority = ?3, assignee_id = ?4, due_date = ?5, label = ?6, attachment_url = ?7 WHERE id = ?8",
            params![clean, description.trim(), priority.as_str(), assignee_id, due_str, label.trim(), attachment_url.trim(), card_id],
        )
        .map_err(|e| format!("Gagal perbarui kartu: {e}"))?;
        Ok(())
    }

    fn move_card(&self, card_id: &str, dest_list_id: &str) -> Result<(), String> {
        self.move_card_to_position(card_id, dest_list_id, None)
    }

    fn move_card_to_position(
        &self,
        card_id: &str,
        dest_list_id: &str,
        before_card_id: Option<&str>,
    ) -> Result<(), String> {
        let conn = self.conn()?;
        let mut stmt = conn
            .prepare("SELECT id FROM task_cards WHERE list_id = ?1 ORDER BY position ASC")
            .map_err(|e| format!("Gagal baca urutan kartu: {e}"))?;
        let mut ids: Vec<String> = stmt
            .query_map(params![dest_list_id], |r| r.get::<_, String>(0))
            .map_err(|e| format!("Gagal map urutan kartu: {e}"))?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Gagal parse urutan kartu: {e}"))?;

        ids.retain(|id| id != card_id);

        if let Some(target_id) = before_card_id {
            if let Some(pos_idx) = ids.iter().position(|id| id == target_id) {
                ids.insert(pos_idx, card_id.to_string());
            } else {
                ids.push(card_id.to_string());
            }
        } else {
            ids.push(card_id.to_string());
        }

        for (i, id) in ids.iter().enumerate() {
            conn.execute(
                "UPDATE task_cards SET list_id = ?1, position = ?2 WHERE id = ?3",
                params![dest_list_id, ((i + 1) * 1000) as i32, id],
            )
            .map_err(|e| format!("Gagal simpan posisi kartu: {e}"))?;
        }
        Ok(())
    }

    fn toggle_card_complete(&self, card_id: &str, is_completed: bool) -> Result<(), String> {
        let conn = self.conn()?;
        let comp_at = if is_completed {
            Some(Local::now().naive_local().format("%Y-%m-%d %H:%M:%S").to_string())
        } else {
            None
        };
        conn.execute(
            "UPDATE task_cards SET is_completed = ?1, completed_at = ?2 WHERE id = ?3",
            params![if is_completed { 1 } else { 0 }, comp_at, card_id],
        )
        .map_err(|e| format!("Gagal ubah status selesai kartu: {e}"))?;
        Ok(())
    }

    fn delete_card(&self, card_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM task_cards WHERE id = ?1", params![card_id])
            .map_err(|e| format!("Gagal hapus kartu: {e}"))?;
        Ok(())
    }

    fn add_checklist_item(&self, card_id: &str, title: &str) -> Result<ChecklistItem, String> {
        let clean = title.trim();
        if clean.is_empty() {
            return Err("Item checklist tidak boleh kosong.".to_string());
        }
        let conn = self.conn()?;
        let id = format!("chk-{}", &Uuid::new_v4().to_string()[..8]);
        conn.execute(
            "INSERT INTO checklist_items (id, card_id, title, is_done) VALUES (?1, ?2, ?3, 0)",
            params![id, card_id, clean],
        )
        .map_err(|e| format!("Gagal tambah checklist: {e}"))?;
        Ok(ChecklistItem {
            id,
            card_id: card_id.to_string(),
            title: clean.to_string(),
            is_done: false,
        })
    }

    fn toggle_checklist_item(&self, item_id: &str, is_done: bool) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE checklist_items SET is_done = ?1 WHERE id = ?2",
            params![if is_done { 1 } else { 0 }, item_id],
        )
        .map_err(|e| format!("Gagal ubah checklist: {e}"))?;
        Ok(())
    }

    fn delete_checklist_item(&self, item_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute("DELETE FROM checklist_items WHERE id = ?1", params![item_id])
            .map_err(|e| format!("Gagal hapus checklist: {e}"))?;
        Ok(())
    }

    fn add_comment(&self, card_id: &str, user_id: &str, body: &str) -> Result<CardComment, String> {
        let clean = body.trim();
        if clean.is_empty() {
            return Err("Komentar tidak boleh kosong.".to_string());
        }
        let conn = self.conn()?;
        let id = format!("cm-{}", &Uuid::new_v4().to_string()[..8]);
        let created_at = Local::now().format("%Y-%m-%d %H:%M").to_string();
        conn.execute(
            "INSERT INTO card_comments (id, card_id, user_id, body, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
            params![id, card_id, user_id, clean, created_at],
        )
        .map_err(|e| format!("Gagal tambah komentar: {e}"))?;
        Ok(CardComment {
            id,
            card_id: card_id.to_string(),
            user_id: user_id.to_string(),
            body: clean.to_string(),
            created_at,
        })
    }

    fn delete_comment(&self, comment_id: &str, actor_user_id: &str) -> Result<(), String> {
        let conn = self.conn()?;
        let owner: String = conn
            .query_row(
                "SELECT user_id FROM card_comments WHERE id = ?1",
                params![comment_id],
                |r| r.get(0),
            )
            .map_err(|_| "Komentar tidak ditemukan.".to_string())?;
        if owner != actor_user_id {
            return Err("Hanya penulis yang dapat menghapus komentar ini.".to_string());
        }
        conn.execute("DELETE FROM card_comments WHERE id = ?1", params![comment_id])
            .map_err(|e| format!("Gagal hapus komentar: {e}"))?;
        Ok(())
    }

    fn list_attendance(&self, year: i32, month: u32) -> Result<Vec<AttendanceRecord>, String> {
        let conn = self.conn()?;
        let prefix = format!("{year}-{month:02}-%");
        let mut stmt = conn
            .prepare(
                "SELECT id, user_id, date, work_mode, check_in, check_out, note
                 FROM attendance_records WHERE date LIKE ?1 ORDER BY date DESC, check_in DESC",
            )
            .map_err(|e| format!("Query absensi gagal: {e}"))?;
        let rows = stmt
            .query_map(params![prefix], |r| {
                let d_str: String = r.get(2)?;
                let mode_str: String = r.get(3)?;
                let date = NaiveDate::parse_from_str(&d_str, "%Y-%m-%d")
                    .unwrap_or_else(|_| Local::now().date_naive());
                Ok(AttendanceRecord {
                    id: r.get(0)?,
                    user_id: r.get(1)?,
                    date,
                    work_mode: WorkMode::from_str(&mode_str),
                    check_in: r.get(4)?,
                    check_out: r.get(5)?,
                    note: r.get(6)?,
                })
            })
            .map_err(|e| format!("Baca absensi gagal: {e}"))?;
        rows.collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Parse absensi gagal: {e}"))
    }

    fn check_in(
        &self,
        user_id: &str,
        date: NaiveDate,
        work_mode: WorkMode,
        time_str: &str,
        note: &str,
    ) -> Result<AttendanceRecord, String> {
        let conn = self.conn()?;
        let d_str = date.format("%Y-%m-%d").to_string();
        let existing: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM attendance_records WHERE user_id = ?1 AND date = ?2",
                params![user_id, d_str],
                |r| r.get(0),
            )
            .unwrap_or(0);
        if existing > 0 {
            return Err("Kamu sudah mencatat absen masuk hari ini.".to_string());
        }
        let id = format!("att-{}", &Uuid::new_v4().to_string()[..8]);
        conn.execute(
            "INSERT INTO attendance_records (id, user_id, date, work_mode, check_in, check_out, note) VALUES (?1, ?2, ?3, ?4, ?5, NULL, ?6)",
            params![id, user_id, d_str, work_mode.as_str(), time_str, note.trim()],
        )
        .map_err(|e| format!("Gagal check-in: {e}"))?;
        Ok(AttendanceRecord {
            id,
            user_id: user_id.to_string(),
            date,
            work_mode,
            check_in: time_str.to_string(),
            check_out: None,
            note: note.trim().to_string(),
        })
    }

    fn check_out(&self, user_id: &str, date: NaiveDate, time_str: &str) -> Result<(), String> {
        let conn = self.conn()?;
        let d_str = date.format("%Y-%m-%d").to_string();
        let updated = conn
            .execute(
                "UPDATE attendance_records SET check_out = ?1 WHERE user_id = ?2 AND date = ?3",
                params![time_str, user_id, d_str],
            )
            .map_err(|e| format!("Gagal check-out: {e}"))?;
        if updated == 0 {
            return Err("Belum ada absen masuk hari ini untuk di-check-out.".to_string());
        }
        Ok(())
    }

    fn list_leave_requests(&self, year: i32) -> Result<Vec<LeaveRequest>, String> {
        let conn = self.conn()?;
        let prefix = format!("{year}-%");
        let mut stmt = conn
            .prepare(
                "SELECT id, user_id, project_id, leave_type, start_date, end_date, working_days, reason, status, decided_by, decision_note, created_at
                 FROM leave_requests WHERE start_date LIKE ?1 ORDER BY created_at DESC",
            )
            .map_err(|e| format!("Query cuti gagal: {e}"))?;
        let rows = stmt
            .query_map(params![prefix], |r| {
                let lt: String = r.get(3)?;
                let sd: String = r.get(4)?;
                let ed: String = r.get(5)?;
                let st: String = r.get(8)?;
                Ok(LeaveRequest {
                    id: r.get(0)?,
                    user_id: r.get(1)?,
                    project_id: r.get(2)?,
                    leave_type: LeaveType::from_str(&lt),
                    start_date: NaiveDate::parse_from_str(&sd, "%Y-%m-%d")
                        .unwrap_or_else(|_| Local::now().date_naive()),
                    end_date: NaiveDate::parse_from_str(&ed, "%Y-%m-%d")
                        .unwrap_or_else(|_| Local::now().date_naive()),
                    working_days: r.get(6)?,
                    reason: r.get(7)?,
                    status: ApprovalStatus::from_str(&st),
                    decided_by: r.get(9)?,
                    decision_note: r.get(10)?,
                    created_at: r.get(11)?,
                })
            })
            .map_err(|e| format!("Baca cuti gagal: {e}"))?;
        rows.collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Parse cuti gagal: {e}"))
    }

    fn annual_leave_used(&self, user_id: &str, year: i32) -> Result<i32, String> {
        let conn = self.conn()?;
        let prefix = format!("{year}-%");
        let used: i32 = conn
            .query_row(
                "SELECT COALESCE(SUM(working_days), 0) FROM leave_requests
                 WHERE user_id = ?1 AND leave_type = 'cuti' AND status IN ('approved', 'pending') AND start_date LIKE ?2",
                params![user_id, prefix],
                |r| r.get(0),
            )
            .map_err(|e| format!("Gagal hitung kuota cuti: {e}"))?;
        Ok(used)
    }

    fn submit_leave_request(
        &self,
        user_id: &str,
        project_id: Option<&str>,
        leave_type: LeaveType,
        start_date: NaiveDate,
        end_date: NaiveDate,
        reason: &str,
    ) -> Result<LeaveRequest, String> {
        let clean_reason = reason.trim();
        if clean_reason.is_empty() {
            return Err("Alasan pengajuan wajib diisi.".to_string());
        }
        let working_days = count_working_days(start_date, end_date)?;
        if working_days <= 0 {
            return Err("Rentang tanggal hanya jatuh pada akhir pekan atau tanggal merah nasional.".to_string());
        }

        if leave_type.deducts_annual_quota() {
            let year = start_date.year();
            let used = self.annual_leave_used(user_id, year)?;
            let remaining = ANNUAL_LEAVE_MAX_DAYS - used;
            if working_days > remaining {
                return Err(format!(
                    "Jatah cuti tahunan tidak cukup. Tersisa {remaining} hari dari batas {ANNUAL_LEAVE_MAX_DAYS} hari pada tahun {year} (pengajuan ini {working_days} hari kerja)."
                ));
            }
        }

        let conn = self.conn()?;
        let id = format!("lv-{}", &Uuid::new_v4().to_string()[..8]);
        let created_at = Local::now().format("%Y-%m-%d %H:%M").to_string();
        conn.execute(
            "INSERT INTO leave_requests (id, user_id, project_id, leave_type, start_date, end_date, working_days, reason, status, decided_by, decision_note, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'pending', NULL, '', ?9)",
            params![
                id,
                user_id,
                project_id,
                leave_type.as_str(),
                start_date.format("%Y-%m-%d").to_string(),
                end_date.format("%Y-%m-%d").to_string(),
                working_days,
                clean_reason,
                created_at
            ],
        )
        .map_err(|e| format!("Gagal menyimpan pengajuan: {e}"))?;

        Ok(LeaveRequest {
            id,
            user_id: user_id.to_string(),
            project_id: project_id.map(|s| s.to_string()),
            leave_type,
            start_date,
            end_date,
            working_days,
            reason: clean_reason.to_string(),
            status: ApprovalStatus::Pending,
            decided_by: None,
            decision_note: String::new(),
            created_at,
        })
    }

    fn decide_leave_request(
        &self,
        request_id: &str,
        approver_id: &str,
        status: ApprovalStatus,
        note: &str,
    ) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE leave_requests SET status = ?1, decided_by = ?2, decision_note = ?3 WHERE id = ?4",
            params![status.as_str(), approver_id, note.trim(), request_id],
        )
        .map_err(|e| format!("Gagal memperbarui status pengajuan: {e}"))?;
        Ok(())
    }

    fn list_reimburse_requests(&self) -> Result<Vec<ReimburseRequest>, String> {
        let conn = self.conn()?;
        let mut stmt = conn
            .prepare(
                "SELECT id, user_id, project_id, category, amount_idr, expense_date, description, receipt_url, status, decided_by, created_at
                 FROM reimburse_requests ORDER BY created_at DESC",
            )
            .map_err(|e| format!("Query reimburse gagal: {e}"))?;
        let rows = stmt
            .query_map([], |r| {
                let cat: String = r.get(3)?;
                let ed: String = r.get(5)?;
                let st: String = r.get(8)?;
                Ok(ReimburseRequest {
                    id: r.get(0)?,
                    user_id: r.get(1)?,
                    project_id: r.get(2)?,
                    category: ReimburseCategory::from_str(&cat),
                    amount_idr: r.get(4)?,
                    expense_date: NaiveDate::parse_from_str(&ed, "%Y-%m-%d")
                        .unwrap_or_else(|_| Local::now().date_naive()),
                    description: r.get(6)?,
                    receipt_url: r.get(7)?,
                    status: ApprovalStatus::from_str(&st),
                    decided_by: r.get(9)?,
                    created_at: r.get(10)?,
                })
            })
            .map_err(|e| format!("Baca reimburse gagal: {e}"))?;
        rows.collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Parse reimburse gagal: {e}"))
    }

    fn submit_reimburse(
        &self,
        user_id: &str,
        project_id: Option<&str>,
        category: ReimburseCategory,
        amount_idr: i64,
        expense_date: NaiveDate,
        description: &str,
        receipt_url: &str,
    ) -> Result<ReimburseRequest, String> {
        if amount_idr <= 0 {
            return Err("Nominal reimburse harus lebih dari Rp 0.".to_string());
        }
        let clean_desc = description.trim();
        if clean_desc.is_empty() {
            return Err("Keterangan reimburse wajib diisi.".to_string());
        }
        let conn = self.conn()?;
        let id = format!("rb-{}", &Uuid::new_v4().to_string()[..8]);
        let created_at = Local::now().format("%Y-%m-%d %H:%M").to_string();
        conn.execute(
            "INSERT INTO reimburse_requests (id, user_id, project_id, category, amount_idr, expense_date, description, receipt_url, status, decided_by, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'pending', NULL, ?9)",
            params![
                id,
                user_id,
                project_id,
                category.as_str(),
                amount_idr,
                expense_date.format("%Y-%m-%d").to_string(),
                clean_desc,
                receipt_url.trim(),
                created_at
            ],
        )
        .map_err(|e| format!("Gagal ajukan reimburse: {e}"))?;

        Ok(ReimburseRequest {
            id,
            user_id: user_id.to_string(),
            project_id: project_id.map(|s| s.to_string()),
            category,
            amount_idr,
            expense_date,
            description: clean_desc.to_string(),
            receipt_url: receipt_url.trim().to_string(),
            status: ApprovalStatus::Pending,
            decided_by: None,
            created_at,
        })
    }

    fn decide_reimburse(
        &self,
        request_id: &str,
        approver_id: &str,
        status: ApprovalStatus,
    ) -> Result<(), String> {
        let conn = self.conn()?;
        conn.execute(
            "UPDATE reimburse_requests SET status = ?1, decided_by = ?2 WHERE id = ?3",
            params![status.as_str(), approver_id, request_id],
        )
        .map_err(|e| format!("Gagal ubah status reimburse: {e}"))?;
        Ok(())
    }
}

fn map_card_row(r: &rusqlite::Row<'_>) -> rusqlite::Result<TaskCard> {
    let prio_str: String = r.get(5)?;
    let due_str: Option<String> = r.get(7)?;
    let is_comp: i32 = r.get(8)?;
    let comp_str: Option<String> = r.get(9)?;
    Ok(TaskCard {
        id: r.get(0)?,
        project_id: r.get(1)?,
        list_id: r.get(2)?,
        title: r.get(3)?,
        description: r.get(4)?,
        priority: Priority::from_str(&prio_str),
        assignee_id: r.get(6)?,
        due_date: due_str.and_then(|s| NaiveDate::parse_from_str(&s, "%Y-%m-%d").ok()),
        is_completed: is_comp != 0,
        completed_at: comp_str
            .and_then(|s| NaiveDateTime::parse_from_str(&s, "%Y-%m-%d %H:%M:%S").ok()),
        label: r.get(10)?,
        attachment_url: r.get(11)?,
        position: r.get(12)?,
        checklist: Vec::new(),
        comments: Vec::new(),
    })
}

fn attach_card_children(conn: &Connection, cards: &mut [TaskCard]) -> Result<(), String> {
    for c in cards.iter_mut() {
        let mut cstmt = conn
            .prepare("SELECT id, card_id, title, is_done FROM checklist_items WHERE card_id = ?1 ORDER BY rowid ASC")
            .map_err(|e| format!("Query checklist gagal: {e}"))?;
        c.checklist = cstmt
            .query_map(params![c.id], |r| {
                let d: i32 = r.get(3)?;
                Ok(ChecklistItem {
                    id: r.get(0)?,
                    card_id: r.get(1)?,
                    title: r.get(2)?,
                    is_done: d != 0,
                })
            })
            .map_err(|e| format!("Baca checklist gagal: {e}"))?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Parse checklist gagal: {e}"))?;

        let mut cmstmt = conn
            .prepare("SELECT id, card_id, user_id, body, created_at FROM card_comments WHERE card_id = ?1 ORDER BY rowid ASC")
            .map_err(|e| format!("Query comments gagal: {e}"))?;
        c.comments = cmstmt
            .query_map(params![c.id], |r| {
                Ok(CardComment {
                    id: r.get(0)?,
                    card_id: r.get(1)?,
                    user_id: r.get(2)?,
                    body: r.get(3)?,
                    created_at: r.get(4)?,
                })
            })
            .map_err(|e| format!("Baca comments gagal: {e}"))?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Parse comments gagal: {e}"))?;
    }
    Ok(())
}
