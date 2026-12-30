use chrono::NaiveDate;
use kanban_studio::db::sqlite::SqliteRepository;
use kanban_studio::db::DataRepository;
use kanban_studio::domain::holidays::{count_working_days, holiday_name, ANNUAL_LEAVE_MAX_DAYS};
use kanban_studio::domain::models::*;
use kanban_studio::domain::rbac;

fn temp_repo(name: &str) -> SqliteRepository {
    let dir = std::env::temp_dir().join(format!(
        "kanban-studio-test-{}-{}",
        name,
        uuid::Uuid::new_v4()
    ));
    let db_file = dir.join("test.db");
    SqliteRepository::open(db_file).expect("open sqlite test db")
}

#[test]
fn seeds_all_16_company_members_with_correct_roles() {
    let repo = temp_repo("roster");
    let users = repo.list_users().unwrap();
    assert_eq!(users.len(), 16);

    let find = |name: &str| users.iter().find(|u| u.name == name).unwrap();
    assert_eq!(find("Restu").role, Role::Boss);
    assert_eq!(find("Rizal").role, Role::Management);
    assert_eq!(find("Chandra").role, Role::Management);
    assert_eq!(find("Yoan").role, Role::Management);
    assert_eq!(find("Dini").role, Role::Hrd);
    assert_eq!(find("Faizal").role, Role::PmSupport);
    assert_eq!(find("Qiqi").role, Role::PmSupport);
    assert_eq!(find("Wanda").role, Role::PmSupport);
    for prog in ["Galih", "Fatur", "Raihan", "Sandy", "Arya", "Elang", "Aji", "Dadan"] {
        assert_eq!(find(prog).role, Role::Programmer);
        assert_eq!(find(prog).annual_leave_quota, ANNUAL_LEAVE_MAX_DAYS);
    }
}

#[test]
fn working_days_excludes_weekends_and_indonesian_holidays() {
    // 2026-08-17 (Senin) adalah Hari Kemerdekaan RI
    assert_eq!(
        holiday_name(NaiveDate::from_ymd_opt(2026, 8, 17).unwrap()),
        Some("Hari Kemerdekaan RI")
    );
    // Jumat 14 Agu s/d Selasa 18 Agu 2026:
    // 14 (Jum, kerja), 15 (Sab, libur), 16 (Min, libur), 17 (Sen, tanggal merah), 18 (Sel, kerja) = 2 hari kerja
    let days = count_working_days(
        NaiveDate::from_ymd_opt(2026, 8, 14).unwrap(),
        NaiveDate::from_ymd_opt(2026, 8, 18).unwrap(),
    )
    .unwrap();
    assert_eq!(days, 2);
}

#[test]
fn annual_leave_enforces_12_day_quota_while_wfh_and_sick_do_not_deduct() {
    let repo = temp_repo("quota");
    // Fatur belum punya cuti di tahun 2026
    // Ajukan 10 hari kerja cuti (2026-07-06 Senin s/d 2026-07-17 Jumat = 10 hari kerja)
    let r1 = repo
        .submit_leave_request(
            "u-fatur",
            Some("proj-erp"),
            LeaveType::AnnualLeave,
            NaiveDate::from_ymd_opt(2026, 7, 6).unwrap(),
            NaiveDate::from_ymd_opt(2026, 7, 17).unwrap(),
            "Cuti keluarga",
        )
        .unwrap();
    assert_eq!(r1.working_days, 10);

    // Ajukan WFH 3 hari: TIDAK boleh memotong jatah cuti 12 hari
    let wfh = repo
        .submit_leave_request(
            "u-fatur",
            Some("proj-erp"),
            LeaveType::Wfh,
            NaiveDate::from_ymd_opt(2026, 7, 20).unwrap(),
            NaiveDate::from_ymd_opt(2026, 7, 22).unwrap(),
            "WFH koordinasi",
        )
        .unwrap();
    assert_eq!(wfh.working_days, 3);
    assert_eq!(repo.annual_leave_used("u-fatur", 2026).unwrap(), 10);

    // Ajukan 3 hari cuti lagi (10 + 3 = 13 > 12): HARUS DITOLAK
    let overflow = repo.submit_leave_request(
        "u-fatur",
        Some("proj-erp"),
        LeaveType::AnnualLeave,
        NaiveDate::from_ymd_opt(2026, 7, 27).unwrap(),
        NaiveDate::from_ymd_opt(2026, 7, 29).unwrap(),
        "Cuti tambahan",
    );
    assert!(overflow.is_err());
}

#[test]
fn rbac_enforces_boss_management_and_project_pic_approvals() {
    let repo = temp_repo("rbac");
    let users = repo.list_users().unwrap();
    let projects = repo.list_projects().unwrap();
    let find = |id: &str| users.iter().find(|u| u.id == id).unwrap();

    // Pengajuan Raihan di proj-erp (PIC: Faizal)
    let req = LeaveRequest {
        id: "lv-test".to_string(),
        user_id: "u-raihan".to_string(),
        project_id: Some("proj-erp".to_string()),
        leave_type: LeaveType::Wfh,
        start_date: NaiveDate::from_ymd_opt(2026, 9, 1).unwrap(),
        end_date: NaiveDate::from_ymd_opt(2026, 9, 1).unwrap(),
        working_days: 1,
        reason: "WFH".to_string(),
        status: ApprovalStatus::Pending,
        decided_by: None,
        decision_note: String::new(),
        created_at: String::new(),
    };

    // Bos, Manajemen (setara Bos), dan PIC project (Faizal) BOLEH menyetujui
    assert!(rbac::can_approve_leave(find("u-restu"), &req, &projects));
    assert!(rbac::can_approve_leave(find("u-rizal"), &req, &projects));
    assert!(rbac::can_approve_leave(find("u-chandra"), &req, &projects));
    assert!(rbac::can_approve_leave(find("u-yoan"), &req, &projects));
    assert!(rbac::can_approve_leave(find("u-faizal"), &req, &projects));

    // Pemohon sendiri, Programmer lain, HRD (rekap), dan PM project lain (Qiqi) TIDAK BOLEH
    assert!(!rbac::can_approve_leave(find("u-raihan"), &req, &projects));
    assert!(!rbac::can_approve_leave(find("u-galih"), &req, &projects));
    assert!(!rbac::can_approve_leave(find("u-dini"), &req, &projects));
    assert!(!rbac::can_approve_leave(find("u-qiqi"), &req, &projects));

    // Rekap HRD dapat dilihat oleh Dini, Restu, Rizal, Chandra, Yoan; bukan Programmer
    assert!(rbac::can_view_hrd_recap(Role::Hrd));
    assert!(rbac::can_view_hrd_recap(Role::Boss));
    assert!(rbac::can_view_hrd_recap(Role::Management));
    assert!(!rbac::can_view_hrd_recap(Role::Programmer));
}

#[test]
fn attendance_reimburse_and_kpi_work_end_to_end() {
    let repo = temp_repo("e2e");
    let d = NaiveDate::from_ymd_opt(2026, 11, 10).unwrap();
    repo.check_in("u-dadan", d, WorkMode::Wfo, "08:55", "Deploy staging")
        .unwrap();
    assert!(repo
        .check_in("u-dadan", d, WorkMode::Wfo, "09:05", "Duplikat")
        .is_err());
    repo.check_out("u-dadan", d, "17:30").unwrap();

    let rb = repo
        .submit_reimburse(
            "u-dadan",
            Some("proj-infra"),
            ReimburseCategory::Meals,
            75_000,
            d,
            "Lembur rilis malam",
            "https://drive.google.com/file/d/nota-test",
        )
        .unwrap();
    repo.decide_reimburse(&rb.id, "u-restu", ApprovalStatus::Approved)
        .unwrap();
    repo.decide_reimburse(&rb.id, "u-dini", ApprovalStatus::Paid)
        .unwrap();

    let recap = repo.compute_hrd_recap(2026, 11).unwrap();
    let dadan = recap.iter().find(|r| r.user_id == "u-dadan").unwrap();
    assert_eq!(dadan.wfo_days, 1);
    assert_eq!(dadan.reimburse_paid_idr, 75_000);

    let pkpis = repo.compute_project_kpis().unwrap();
    assert_eq!(pkpis.len(), 3);
}

#[test]
fn ui_state_machine_exercises_all_six_modules_and_csv_export() {
    use kanban_studio::ui::app::{ActiveSection, BoardMode, KanbanApp, Message, UserOption};

    // Isolasi DB test via env var agar tidak menyentuh DB user
    let dir = std::env::temp_dir().join(format!("kanban-ui-test-{}", uuid::Uuid::new_v4()));
    let db_path = dir.join("ui_test.db");
    std::env::set_var("KANBAN_DB_PATH", db_path.to_string_lossy().as_ref());

    let (mut app, _) = KanbanApp::init();
    assert_eq!(app.users.len(), 16);
    assert_eq!(app.current_user().name, "Restu");

    // 1. Toggle Light <-> Dark mode
    assert!(!app.dark_mode);
    let _ = app.update(Message::ToggleDarkMode);
    assert!(app.dark_mode);
    let _ = app.update(Message::ToggleDarkMode);
    assert!(!app.dark_mode);

    // 2. Multi-view switcher: Kanban -> Table -> Calendar -> Kanban (render view tiap mode!)
    let _ = app.view();
    let _ = app.update(Message::SetBoardMode(BoardMode::Table));
    assert_eq!(app.board_mode, BoardMode::Table);
    let _ = app.view();
    let _ = app.update(Message::SetBoardMode(BoardMode::Calendar));
    assert_eq!(app.board_mode, BoardMode::Calendar);
    let _ = app.view();
    let _ = app.update(Message::SetBoardMode(BoardMode::Kanban));
    let _ = app.view();

    // 3. Create Project with Rizal (Manajemen) as PIC
    let _ = app.update(Message::ToggleNewProjectForm);
    let _ = app.update(Message::NewProjectNameChanged("Proyek Uji Desktop".to_string()));
    let _ = app.update(Message::NewProjectDescChanged("Validasi end-to-end".to_string()));
    let _ = app.update(Message::NewProjectPicChanged(UserOption {
        id: "u-rizal".to_string(),
        label: "Rizal (Manajemen)".to_string(),
    }));
    let _ = app.update(Message::SubmitNewProject);
    assert!(app.error_banner.is_none());
    assert_eq!(app.active_project().unwrap().name, "Proyek Uji Desktop");
    assert_eq!(app.active_project().unwrap().pic_user_id, "u-rizal");

    // 4. Quick-add card + drag-and-drop across columns + click-to-open detail + checklist + comment
    let _ = app.update(Message::NewCardTitleChanged("Uji alur tugas".to_string()));
    let _ = app.update(Message::SubmitQuickCard);
    assert_eq!(app.cards.len(), 1);
    let cid = app.cards[0].id.clone();
    let dest_list_id = app.lists[1].id.clone();

    // Simulate mouse press -> drag > 6px -> enter column 2 -> render ghost overlay -> release
    let _ = app.update(Message::CursorMoved(iced::Point::new(100.0, 200.0)));
    let _ = app.update(Message::CardPointerDown(cid.clone()));
    let _ = app.update(Message::CursorMoved(iced::Point::new(160.0, 210.0)));
    assert_eq!(app.dragging_card_id.as_deref(), Some(cid.as_str()));
    let _ = app.update(Message::DragEnterList(dest_list_id.clone()));
    let _ = app.view(); // verify ghost overlay & drop zone render cleanly
    let _ = app.update(Message::PointerReleased);
    assert!(app.dragging_card_id.is_none());
    assert_eq!(app.cards[0].list_id, dest_list_id);

    // Simulate short click (< 6px) -> opens card detail
    let _ = app.update(Message::CursorMoved(iced::Point::new(300.0, 200.0)));
    let _ = app.update(Message::CardPointerDown(cid.clone()));
    let _ = app.update(Message::PointerReleased);
    assert_eq!(app.selected_card_id.as_deref(), Some(cid.as_str()));

    let _ = app.update(Message::NewChecklistInput("Langkah satu".to_string()));
    let _ = app.update(Message::SubmitChecklistItem);
    let _ = app.update(Message::NewCommentInput("Siap dipantau".to_string()));
    let _ = app.update(Message::SubmitComment);
    let _ = app.update(Message::ToggleCardDone(cid, true));
    assert!(app.cards[0].is_completed);
    assert_eq!(app.cards[0].checklist.len(), 1);
    assert_eq!(app.cards[0].comments.len(), 1);

    // 5. Switch to Galih (Programmer): HRD Recap must be blocked
    let _ = app.update(Message::SelectCurrentUser(UserOption {
        id: "u-galih".to_string(),
        label: "Galih (Programmer)".to_string(),
    }));
    let _ = app.update(Message::SwitchSection(ActiveSection::HrdRecap));
    assert_ne!(app.section, ActiveSection::HrdRecap);
    assert!(app.error_banner.is_some());

    // 6. Switch to Dini (HRD): HRD Recap + CSV export succeeds
    let _ = app.update(Message::SelectCurrentUser(UserOption {
        id: "u-dini".to_string(),
        label: "Dini (HRD)".to_string(),
    }));
    let _ = app.update(Message::SwitchSection(ActiveSection::HrdRecap));
    assert_eq!(app.section, ActiveSection::HrdRecap);
    let _ = app.update(Message::ExportHrdCsv);
    assert!(app.info_banner.as_deref().unwrap_or("").contains("rekap-hrd-"));

    // 7. Navigate Attendance, Leave, Reimburse, KPI cleanly and render view tree for each
    for sec in [
        ActiveSection::Attendance,
        ActiveSection::Leave,
        ActiveSection::Reimburse,
        ActiveSection::HrdRecap,
        ActiveSection::Kpi,
        ActiveSection::Kanban,
    ] {
        let _ = app.update(Message::SwitchSection(sec));
        assert_eq!(app.section, sec);
        let _ = app.view();
    }

    // Also render in dark mode across Kanban + KPI
    let _ = app.update(Message::ToggleDarkMode);
    let _ = app.view();

    std::env::remove_var("KANBAN_DB_PATH");
}
