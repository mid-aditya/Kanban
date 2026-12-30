use chrono::{Datelike, Local, NaiveDate};
use iced::widget::{
    button, column, container, image, pick_list, row, scrollable, stack, text, Space,
};
use iced::{event, keyboard, mouse, Alignment, Element, Length, Padding, Point, Subscription, Task, Theme};

use crate::db::sqlite::SqliteRepository;
use crate::db::supabase_sync::BackendConfig;
use crate::db::DataRepository;
use crate::domain::models::*;
use crate::domain::rbac;
use crate::ui::theme::{self, Palette};
use crate::ui::views;

pub const LOGO_PNG_BYTES: &[u8] = include_bytes!("../../assets/logo-256.png");

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ActiveSection {
    Kanban,
    Attendance,
    Leave,
    Reimburse,
    HrdRecap,
    Kpi,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BoardMode {
    Kanban,
    Table,
    Calendar,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UserOption {
    pub id: String,
    pub label: String,
}

impl std::fmt::Display for UserOption {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.label)
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ProjectOption {
    pub id: String,
    pub name: String,
}

impl std::fmt::Display for ProjectOption {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.name)
    }
}

#[derive(Debug, Clone)]
pub enum Message {
    SwitchSection(ActiveSection),
    ToggleDarkMode,
    SelectCurrentUser(UserOption),
    SelectProject(String),
    SetBoardMode(BoardMode),
    DismissBanner,

    // Kanban & Project controls
    ToggleNewProjectForm,
    NewProjectNameChanged(String),
    NewProjectDescChanged(String),
    NewProjectPicChanged(UserOption),
    SubmitNewProject,

    BoardSearchChanged(String),
    SetPriorityFilter(Option<Priority>),
    NewListTitleChanged(String),
    NewListWipChanged(String),
    SubmitNewList,
    AdjustListWip(String, i32),

    NewCardTitleChanged(String),
    NewCardListChanged(String),
    NewCardPriorityChanged(Priority),
    SubmitQuickCard,

    OpenCard(String),
    CloseCard,
    EditCardTitle(String),
    EditCardDesc(String),
    EditCardPriority(Priority),
    EditCardAssignee(UserOption),
    EditCardDue(String),
    EditCardLabel(String),
    EditCardAttachment(String),
    SaveCardEdits,
    MoveCardToList(String, String),
    ToggleCardDone(String, bool),
    DeleteCard(String),

    // Drag-and-drop interaksi mouse
    CardPointerDown(String),
    CursorMoved(Point),
    PointerReleased,
    CancelDragOrModal,
    DragEnterList(String),
    DragExitList(String),
    DragEnterCard(String, String),
    DragExitCard(String),

    NewChecklistInput(String),
    SubmitChecklistItem,
    ToggleChecklistItem(String, bool),
    DeleteChecklistItem(String),

    NewCommentInput(String),
    SubmitComment,
    DeleteComment(String),

    CalendarPrevMonth,
    CalendarNextMonth,
    CalendarToday,
    QuickSetCardDue(Option<i64>),

    // Attendance
    AttendanceModeChanged(WorkMode),
    AttendanceNoteChanged(String),
    SubmitCheckIn,
    SubmitCheckOut,
    PrevPeriodMonth,
    NextPeriodMonth,

    // Leave / WFH / Sick
    LeaveTypeChanged(LeaveType),
    LeaveProjectChanged(ProjectOption),
    LeaveStartChanged(String),
    LeaveEndChanged(String),
    BumpLeaveStart(i64),
    BumpLeaveEnd(i64),
    LeaveReasonChanged(String),
    SubmitLeaveRequest,
    DecideLeave(String, ApprovalStatus),

    // Reimburse
    ReimburseCategoryChanged(ReimburseCategory),
    ReimburseProjectChanged(ProjectOption),
    ReimburseAmountChanged(String),
    ReimburseDateChanged(String),
    BumpReimburseDate(i64),
    ReimburseDescChanged(String),
    ReimburseReceiptChanged(String),
    SubmitReimburse,
    DecideReimburse(String, ApprovalStatus),

    // HRD Recap
    ExportHrdCsv,
}

pub struct KanbanApp {
    pub repo: SqliteRepository,
    pub config: BackendConfig,
    pub logo_handle: image::Handle,
    pub dark_mode: bool,
    pub section: ActiveSection,
    pub board_mode: BoardMode,

    // Drag-and-drop state
    pub cursor_pos: Point,
    pub pending_drag: Option<(String, Point)>,
    pub dragging_card_id: Option<String>,
    pub drag_hover_list_id: Option<String>,
    pub drag_hover_card_id: Option<String>,

    // Cached state from SQLite
    pub users: Vec<User>,
    pub current_user_id: String,
    pub projects: Vec<Project>,
    pub active_project_id: String,
    pub lists: Vec<TaskList>,
    pub cards: Vec<TaskCard>,
    pub attendance: Vec<AttendanceRecord>,
    pub leave_requests: Vec<LeaveRequest>,
    pub reimburse_requests: Vec<ReimburseRequest>,
    pub project_kpis: Vec<ProjectKpi>,
    pub member_kpis: Vec<MemberKpi>,
    pub hrd_recap: Vec<HrdRecapRow>,
    pub annual_leave_used_self: i32,

    // Selected period for attendance, HRD recap, KPI, calendar
    pub period_year: i32,
    pub period_month: u32,
    pub cal_year: i32,
    pub cal_month: u32,

    // Status banners
    pub info_banner: Option<String>,
    pub error_banner: Option<String>,

    // Kanban form states
    pub show_new_project_form: bool,
    pub new_project_name: String,
    pub new_project_desc: String,
    pub new_project_pic_id: String,

    pub board_search: String,
    pub priority_filter: Option<Priority>,
    pub new_list_title: String,
    pub new_list_wip: String,
    pub quick_card_title: String,
    pub quick_card_list_id: String,
    pub quick_card_priority: Priority,

    // Card modal/detail editor
    pub selected_card_id: Option<String>,
    pub edit_title: String,
    pub edit_desc: String,
    pub edit_priority: Priority,
    pub edit_assignee_id: Option<String>,
    pub edit_due: String,
    pub edit_label: String,
    pub edit_attachment: String,
    pub new_checklist_title: String,
    pub new_comment_body: String,

    // Attendance form
    pub att_mode: WorkMode,
    pub att_note: String,

    // Leave form
    pub leave_type: LeaveType,
    pub leave_project_id: Option<String>,
    pub leave_start: String,
    pub leave_end: String,
    pub leave_reason: String,

    // Reimburse form
    pub rb_category: ReimburseCategory,
    pub rb_project_id: Option<String>,
    pub rb_amount: String,
    pub rb_date: String,
    pub rb_desc: String,
    pub rb_receipt: String,
}

impl KanbanApp {
    pub fn init() -> (Self, Task<Message>) {
        let config = BackendConfig::load();
        let repo = SqliteRepository::open(&config.db_path)
            .expect("Gagal membuka database SQLite lokal");

        let today = Local::now().date_naive();
        let today_str = today.format("%Y-%m-%d").to_string();

        let users = repo.list_users().unwrap_or_default();
        let projects = repo.list_projects().unwrap_or_default();

        let current_user_id = users
            .first()
            .map(|u| u.id.clone())
            .unwrap_or_else(|| "u-restu".to_string());
        let active_project_id = projects
            .first()
            .map(|p| p.id.clone())
            .unwrap_or_default();

        let mut app = Self {
            repo,
            config,
            logo_handle: image::Handle::from_bytes(LOGO_PNG_BYTES),
            dark_mode: false,
            section: ActiveSection::Kanban,
            board_mode: BoardMode::Kanban,
            cursor_pos: Point::ORIGIN,
            pending_drag: None,
            dragging_card_id: None,
            drag_hover_list_id: None,
            drag_hover_card_id: None,
            users,
            current_user_id: current_user_id.clone(),
            projects,
            active_project_id: active_project_id.clone(),
            lists: Vec::new(),
            cards: Vec::new(),
            attendance: Vec::new(),
            leave_requests: Vec::new(),
            reimburse_requests: Vec::new(),
            project_kpis: Vec::new(),
            member_kpis: Vec::new(),
            hrd_recap: Vec::new(),
            annual_leave_used_self: 0,
            period_year: today.year(),
            period_month: today.month(),
            cal_year: today.year(),
            cal_month: today.month(),
            info_banner: None,
            error_banner: None,
            show_new_project_form: false,
            new_project_name: String::new(),
            new_project_desc: String::new(),
            new_project_pic_id: current_user_id,
            board_search: String::new(),
            priority_filter: None,
            new_list_title: String::new(),
            new_list_wip: String::new(),
            quick_card_title: String::new(),
            quick_card_list_id: String::new(),
            quick_card_priority: Priority::Medium,
            selected_card_id: None,
            edit_title: String::new(),
            edit_desc: String::new(),
            edit_priority: Priority::None,
            edit_assignee_id: None,
            edit_due: String::new(),
            edit_label: String::new(),
            edit_attachment: String::new(),
            new_checklist_title: String::new(),
            new_comment_body: String::new(),
            att_mode: WorkMode::Wfo,
            att_note: String::new(),
            leave_type: LeaveType::AnnualLeave,
            leave_project_id: if active_project_id.is_empty() {
                None
            } else {
                Some(active_project_id.clone())
            },
            leave_start: today_str.clone(),
            leave_end: today_str.clone(),
            leave_reason: String::new(),
            rb_category: ReimburseCategory::Transport,
            rb_project_id: if active_project_id.is_empty() {
                None
            } else {
                Some(active_project_id)
            },
            rb_amount: String::new(),
            rb_date: today_str,
            rb_desc: String::new(),
            rb_receipt: String::new(),
        };

        app.reload_all();
        (app, Task::none())
    }

    pub fn title(&self) -> String {
        format!("Kanban Studio Desktop ({})", self.current_user().name)
    }

    pub fn theme(&self) -> Theme {
        theme::iced_theme(self.dark_mode)
    }

    pub fn subscription(&self) -> Subscription<Message> {
        event::listen_with(|ev, _status, _id| match ev {
            iced::Event::Mouse(mouse::Event::CursorMoved { position }) => {
                Some(Message::CursorMoved(position))
            }
            iced::Event::Mouse(mouse::Event::ButtonReleased(mouse::Button::Left)) => {
                Some(Message::PointerReleased)
            }
            iced::Event::Keyboard(keyboard::Event::KeyPressed {
                key: keyboard::Key::Named(keyboard::key::Named::Escape),
                ..
            }) => Some(Message::CancelDragOrModal),
            _ => None,
        })
    }

    fn open_card_by_id(&mut self, cid: &str) {
        if let Some(card) = self.cards.iter().find(|c| c.id == cid).cloned() {
            self.selected_card_id = Some(card.id);
            self.edit_title = card.title;
            self.edit_desc = card.description;
            self.edit_priority = card.priority;
            self.edit_assignee_id = card.assignee_id;
            self.edit_due = card
                .due_date
                .map(|d| d.format("%Y-%m-%d").to_string())
                .unwrap_or_default();
            self.edit_label = card.label;
            self.edit_attachment = card.attachment_url;
            self.new_checklist_title.clear();
            self.new_comment_body.clear();
        }
    }

    fn clear_drag_state(&mut self) {
        self.pending_drag = None;
        self.dragging_card_id = None;
        self.drag_hover_list_id = None;
        self.drag_hover_card_id = None;
    }

    pub fn current_user(&self) -> &User {
        self.users
            .iter()
            .find(|u| u.id == self.current_user_id)
            .unwrap_or(&self.users[0])
    }

    pub fn visible_projects(&self) -> Vec<&Project> {
        let user = self.current_user();
        if rbac::can_view_all_projects(user.role) {
            self.projects.iter().filter(|p| !p.is_archived).collect()
        } else {
            self.projects
                .iter()
                .filter(|p| {
                    !p.is_archived
                        && (p.pic_user_id == user.id
                            || p.member_ids.iter().any(|m| m == &user.id))
                })
                .collect()
        }
    }

    pub fn active_project(&self) -> Option<&Project> {
        self.projects.iter().find(|p| p.id == self.active_project_id)
    }

    pub fn user_name(&self, id: &str) -> String {
        self.users
            .iter()
            .find(|u| u.id == id)
            .map(|u| u.name.clone())
            .unwrap_or_else(|| "Tidak diketahui".to_string())
    }

    pub fn reload_all(&mut self) {
        self.users = self.repo.list_users().unwrap_or_default();
        self.projects = self.repo.list_projects().unwrap_or_default();

        // Pastikan active_project_id dapat diakses user aktif
        let visible_ids: Vec<String> = self
            .visible_projects()
            .into_iter()
            .map(|p| p.id.clone())
            .collect();
        if !visible_ids.contains(&self.active_project_id) {
            self.active_project_id = visible_ids.first().cloned().unwrap_or_default();
        }

        if !self.active_project_id.is_empty() {
            self.lists = self
                .repo
                .list_task_lists(&self.active_project_id)
                .unwrap_or_default();
            self.cards = self
                .repo
                .list_cards(&self.active_project_id)
                .unwrap_or_default();
            if !self.lists.iter().any(|l| l.id == self.quick_card_list_id) {
                self.quick_card_list_id = self
                    .lists
                    .first()
                    .map(|l| l.id.clone())
                    .unwrap_or_default();
            }
        } else {
            self.lists.clear();
            self.cards.clear();
            self.quick_card_list_id.clear();
        }

        self.attendance = self
            .repo
            .list_attendance(self.period_year, self.period_month)
            .unwrap_or_default();
        self.leave_requests = self
            .repo
            .list_leave_requests(self.period_year)
            .unwrap_or_default();
        self.reimburse_requests = self.repo.list_reimburse_requests().unwrap_or_default();
        self.project_kpis = self.repo.compute_project_kpis().unwrap_or_default();
        self.member_kpis = self
            .repo
            .compute_member_kpis(self.period_year, self.period_month)
            .unwrap_or_default();
        self.hrd_recap = self
            .repo
            .compute_hrd_recap(self.period_year, self.period_month)
            .unwrap_or_default();
        self.annual_leave_used_self = self
            .repo
            .annual_leave_used(&self.current_user_id, self.period_year)
            .unwrap_or(0);
    }

    fn set_ok(&mut self, msg: impl Into<String>) {
        self.info_banner = Some(msg.into());
        self.error_banner = None;
    }

    fn set_err(&mut self, msg: impl Into<String>) {
        self.error_banner = Some(msg.into());
        self.info_banner = None;
    }

    pub fn update(&mut self, message: Message) -> Task<Message> {
        match message {
            Message::SwitchSection(sec) => {
                if sec == ActiveSection::HrdRecap
                    && !rbac::can_view_hrd_recap(self.current_user().role)
                {
                    self.set_err("Menu Rekap HRD hanya dapat diakses oleh HRD (Dini), Bos, atau Manajemen.");
                } else {
                    self.section = sec;
                    self.error_banner = None;
                    self.reload_all();
                }
            }
            Message::ToggleDarkMode => {
                self.dark_mode = !self.dark_mode;
            }
            Message::SelectCurrentUser(opt) => {
                self.current_user_id = opt.id;
                self.selected_card_id = None;
                self.info_banner = None;
                self.error_banner = None;
                if self.section == ActiveSection::HrdRecap
                    && !rbac::can_view_hrd_recap(self.current_user().role)
                {
                    self.section = ActiveSection::Kanban;
                }
                self.reload_all();
            }
            Message::SelectProject(pid) => {
                self.active_project_id = pid;
                self.selected_card_id = None;
                self.reload_all();
            }
            Message::SetBoardMode(mode) => {
                self.board_mode = mode;
            }
            Message::DismissBanner => {
                self.info_banner = None;
                self.error_banner = None;
            }

            // New Project
            Message::ToggleNewProjectForm => {
                self.show_new_project_form = !self.show_new_project_form;
            }
            Message::NewProjectNameChanged(v) => self.new_project_name = v,
            Message::NewProjectDescChanged(v) => self.new_project_desc = v,
            Message::NewProjectPicChanged(opt) => self.new_project_pic_id = opt.id,
            Message::SubmitNewProject => {
                if !rbac::can_create_project(self.current_user().role) {
                    self.set_err("Hanya Bos, Manajemen, atau PM/Support yang dapat membuat project baru.");
                    return Task::none();
                }
                let member_ids = vec![self.current_user_id.clone(), self.new_project_pic_id.clone()];
                match self.repo.create_project(
                    &self.new_project_name,
                    &self.new_project_desc,
                    &self.new_project_pic_id,
                    "#2C3E35",
                    &member_ids,
                ) {
                    Ok(proj) => {
                        self.active_project_id = proj.id;
                        self.new_project_name.clear();
                        self.new_project_desc.clear();
                        self.show_new_project_form = false;
                        self.reload_all();
                        self.set_ok(format!("Project \"{}\" berhasil dibuat.", proj.name));
                    }
                    Err(e) => self.set_err(e),
                }
            }

            // Kanban search, filter, list & card CRUD
            Message::BoardSearchChanged(v) => self.board_search = v,
            Message::SetPriorityFilter(p) => self.priority_filter = p,
            Message::NewListTitleChanged(v) => self.new_list_title = v,
            Message::NewListWipChanged(v) => self.new_list_wip = v,
            Message::SubmitNewList => {
                let Some(proj) = self.active_project().cloned() else {
                    return Task::none();
                };
                if !rbac::can_manage_lists(self.current_user(), &proj) {
                    self.set_err("Kamu tidak memiliki izin menambah daftar pada project ini.");
                    return Task::none();
                }
                let wip = if self.new_list_wip.trim().is_empty() {
                    None
                } else {
                    match self.new_list_wip.trim().parse::<i32>() {
                        Ok(n) if (1..=100).contains(&n) => Some(n),
                        _ => {
                            self.set_err("Batas WIP harus angka 1 sampai 100 atau kosong.");
                            return Task::none();
                        }
                    }
                };
                match self
                    .repo
                    .create_task_list(&proj.id, &self.new_list_title, wip)
                {
                    Ok(_) => {
                        self.new_list_title.clear();
                        self.new_list_wip.clear();
                        self.reload_all();
                        self.set_ok("Daftar kolom baru ditambahkan.");
                    }
                    Err(e) => self.set_err(e),
                }
            }
            Message::AdjustListWip(list_id, delta) => {
                let Some(proj) = self.active_project().cloned() else {
                    return Task::none();
                };
                if !rbac::can_manage_lists(self.current_user(), &proj) {
                    self.set_err("Hanya PIC project, PM, Manajemen, atau Bos yang dapat mengubah batas WIP.");
                    return Task::none();
                }
                let cur = self
                    .lists
                    .iter()
                    .find(|l| l.id == list_id)
                    .and_then(|l| l.wip_limit)
                    .unwrap_or(0);
                let next = if cur + delta <= 0 {
                    None
                } else {
                    Some((cur + delta).min(100))
                };
                match self.repo.update_list_wip(&list_id, next) {
                    Ok(_) => self.reload_all(),
                    Err(e) => self.set_err(e),
                }
            }

            Message::NewCardTitleChanged(v) => self.quick_card_title = v,
            Message::NewCardListChanged(lid) => self.quick_card_list_id = lid,
            Message::NewCardPriorityChanged(p) => self.quick_card_priority = p,
            Message::SubmitQuickCard => {
                let Some(proj) = self.active_project().cloned() else {
                    return Task::none();
                };
                if !rbac::can_edit_tasks(self.current_user(), &proj) {
                    self.set_err("Akun HRD bersifat read-only terhadap tugas proyek.");
                    return Task::none();
                }
                if self.quick_card_list_id.is_empty() {
                    self.set_err("Pilih daftar tujuan terlebih dahulu.");
                    return Task::none();
                }
                let assignee = Some(self.current_user_id.as_str());
                match self.repo.create_card(
                    &proj.id,
                    &self.quick_card_list_id,
                    &self.quick_card_title,
                    self.quick_card_priority,
                    assignee,
                    None,
                    "",
                ) {
                    Ok(_) => {
                        self.quick_card_title.clear();
                        self.reload_all();
                        self.set_ok("Kartu tugas baru ditambahkan.");
                    }
                    Err(e) => self.set_err(e),
                }
            }

            Message::OpenCard(cid) => {
                self.open_card_by_id(&cid);
            }
            Message::CloseCard => {
                self.selected_card_id = None;
            }
            Message::CardPointerDown(cid) => {
                let can_edit = self
                    .active_project()
                    .map(|pr| rbac::can_edit_tasks(self.current_user(), pr))
                    .unwrap_or(false);
                if can_edit {
                    self.pending_drag = Some((cid, self.cursor_pos));
                } else {
                    self.open_card_by_id(&cid);
                }
            }
            Message::CursorMoved(pos) => {
                self.cursor_pos = pos;
                if self.dragging_card_id.is_none() {
                    if let Some((cid, start)) = &self.pending_drag {
                        let dx = pos.x - start.x;
                        let dy = pos.y - start.y;
                        if (dx * dx + dy * dy).sqrt() > 6.0 {
                            self.dragging_card_id = Some(cid.clone());
                        }
                    }
                }
            }
            Message::DragEnterList(lid) => {
                if self.dragging_card_id.is_some() {
                    self.drag_hover_list_id = Some(lid);
                }
            }
            Message::DragExitList(lid) => {
                if self.drag_hover_list_id.as_deref() == Some(lid.as_str()) {
                    self.drag_hover_list_id = None;
                    self.drag_hover_card_id = None;
                }
            }
            Message::DragEnterCard(lid, cid) => {
                if self.dragging_card_id.is_some() {
                    self.drag_hover_list_id = Some(lid);
                    self.drag_hover_card_id = Some(cid);
                }
            }
            Message::DragExitCard(cid) => {
                if self.drag_hover_card_id.as_deref() == Some(cid.as_str()) {
                    self.drag_hover_card_id = None;
                }
            }
            Message::PointerReleased => {
                if let Some(dragged_id) = self.dragging_card_id.clone() {
                    let dest_list = self.drag_hover_list_id.clone();
                    let before_card = self
                        .drag_hover_card_id
                        .clone()
                        .filter(|id| id != &dragged_id);
                    self.clear_drag_state();

                    if let Some(dest_lid) = dest_list {
                        let can_edit = self
                            .active_project()
                            .map(|pr| rbac::can_edit_tasks(self.current_user(), pr))
                            .unwrap_or(false);
                        if can_edit {
                            match self.repo.move_card_to_position(
                                &dragged_id,
                                &dest_lid,
                                before_card.as_deref(),
                            ) {
                                Ok(_) => self.reload_all(),
                                Err(e) => self.set_err(e),
                            }
                        }
                    }
                } else if let Some((cid, _)) = self.pending_drag.take() {
                    self.open_card_by_id(&cid);
                }
            }
            Message::CancelDragOrModal => {
                if self.dragging_card_id.is_some() || self.pending_drag.is_some() {
                    self.clear_drag_state();
                } else if self.selected_card_id.is_some() {
                    self.selected_card_id = None;
                }
            }
            Message::EditCardTitle(v) => self.edit_title = v,
            Message::EditCardDesc(v) => self.edit_desc = v,
            Message::EditCardPriority(p) => self.edit_priority = p,
            Message::EditCardAssignee(opt) => {
                self.edit_assignee_id = if opt.id.is_empty() {
                    None
                } else {
                    Some(opt.id)
                };
            }
            Message::EditCardDue(v) => self.edit_due = v,
            Message::EditCardLabel(v) => self.edit_label = v,
            Message::EditCardAttachment(v) => self.edit_attachment = v,
            Message::SaveCardEdits => {
                let Some(cid) = self.selected_card_id.clone() else {
                    return Task::none();
                };
                let Some(proj) = self.active_project().cloned() else {
                    return Task::none();
                };
                if !rbac::can_edit_tasks(self.current_user(), &proj) {
                    self.set_err("Kamu tidak memiliki izin mengedit kartu pada project ini.");
                    return Task::none();
                }
                let parsed_due = if self.edit_due.trim().is_empty() {
                    None
                } else {
                    match NaiveDate::parse_from_str(self.edit_due.trim(), "%Y-%m-%d") {
                        Ok(d) => Some(d),
                        Err(_) => {
                            self.set_err("Format tanggal tenggat harus YYYY-MM-DD (contoh: 2026-12-30).");
                            return Task::none();
                        }
                    }
                };
                match self.repo.update_card(
                    &cid,
                    &self.edit_title,
                    &self.edit_desc,
                    self.edit_priority,
                    self.edit_assignee_id.as_deref(),
                    parsed_due,
                    &self.edit_label,
                    &self.edit_attachment,
                ) {
                    Ok(_) => {
                        self.reload_all();
                        self.set_ok("Perubahan kartu disimpan.");
                    }
                    Err(e) => self.set_err(e),
                }
            }
            Message::MoveCardToList(cid, dest_list_id) => {
                let Some(proj) = self.active_project().cloned() else {
                    return Task::none();
                };
                if !rbac::can_edit_tasks(self.current_user(), &proj) {
                    self.set_err("Akun kamu bersifat read-only pada project ini.");
                    return Task::none();
                }
                match self.repo.move_card(&cid, &dest_list_id) {
                    Ok(_) => self.reload_all(),
                    Err(e) => self.set_err(e),
                }
            }
            Message::ToggleCardDone(cid, done) => {
                let Some(proj) = self.active_project().cloned() else {
                    return Task::none();
                };
                if !rbac::can_edit_tasks(self.current_user(), &proj) {
                    self.set_err("Akun kamu bersifat read-only pada project ini.");
                    return Task::none();
                }
                match self.repo.toggle_card_complete(&cid, done) {
                    Ok(_) => self.reload_all(),
                    Err(e) => self.set_err(e),
                }
            }
            Message::DeleteCard(cid) => {
                let Some(proj) = self.active_project().cloned() else {
                    return Task::none();
                };
                if !rbac::can_manage_lists(self.current_user(), &proj) {
                    self.set_err("Hanya PIC project, PM, Manajemen, atau Bos yang dapat menghapus kartu.");
                    return Task::none();
                }
                match self.repo.delete_card(&cid) {
                    Ok(_) => {
                        self.selected_card_id = None;
                        self.reload_all();
                        self.set_ok("Kartu berhasil dihapus.");
                    }
                    Err(e) => self.set_err(e),
                }
            }

            Message::NewChecklistInput(v) => self.new_checklist_title = v,
            Message::SubmitChecklistItem => {
                if let Some(cid) = self.selected_card_id.clone() {
                    match self.repo.add_checklist_item(&cid, &self.new_checklist_title) {
                        Ok(_) => {
                            self.new_checklist_title.clear();
                            self.reload_all();
                        }
                        Err(e) => self.set_err(e),
                    }
                }
            }
            Message::ToggleChecklistItem(iid, done) => {
                match self.repo.toggle_checklist_item(&iid, done) {
                    Ok(_) => self.reload_all(),
                    Err(e) => self.set_err(e),
                }
            }
            Message::DeleteChecklistItem(iid) => match self.repo.delete_checklist_item(&iid) {
                Ok(_) => self.reload_all(),
                Err(e) => self.set_err(e),
            },

            Message::NewCommentInput(v) => self.new_comment_body = v,
            Message::SubmitComment => {
                if let Some(cid) = self.selected_card_id.clone() {
                    match self
                        .repo
                        .add_comment(&cid, &self.current_user_id, &self.new_comment_body)
                    {
                        Ok(_) => {
                            self.new_comment_body.clear();
                            self.reload_all();
                        }
                        Err(e) => self.set_err(e),
                    }
                }
            }
            Message::DeleteComment(cm_id) => {
                match self.repo.delete_comment(&cm_id, &self.current_user_id) {
                    Ok(_) => self.reload_all(),
                    Err(e) => self.set_err(e),
                }
            }

            Message::CalendarPrevMonth => {
                if self.cal_month == 1 {
                    self.cal_year -= 1;
                    self.cal_month = 12;
                } else {
                    self.cal_month -= 1;
                }
            }
            Message::CalendarNextMonth => {
                if self.cal_month == 12 {
                    self.cal_year += 1;
                    self.cal_month = 1;
                } else {
                    self.cal_month += 1;
                }
            }
            Message::CalendarToday => {
                let today = Local::now().date_naive();
                self.cal_year = today.year();
                self.cal_month = today.month();
            }
            Message::QuickSetCardDue(offset_days) => {
                self.edit_due = match offset_days {
                    Some(d) => (Local::now().date_naive() + chrono::Duration::days(d))
                        .format("%Y-%m-%d")
                        .to_string(),
                    None => String::new(),
                };
            }

            // Attendance
            Message::AttendanceModeChanged(m) => self.att_mode = m,
            Message::AttendanceNoteChanged(v) => self.att_note = v,
            Message::SubmitCheckIn => {
                let now = Local::now();
                let time_str = now.format("%H:%M").to_string();
                match self.repo.check_in(
                    &self.current_user_id,
                    now.date_naive(),
                    self.att_mode,
                    &time_str,
                    &self.att_note,
                ) {
                    Ok(_) => {
                        self.att_note.clear();
                        self.reload_all();
                        self.set_ok(format!("Absen masuk tercatat pada pukul {time_str}."));
                    }
                    Err(e) => self.set_err(e),
                }
            }
            Message::SubmitCheckOut => {
                let now = Local::now();
                let time_str = now.format("%H:%M").to_string();
                match self
                    .repo
                    .check_out(&self.current_user_id, now.date_naive(), &time_str)
                {
                    Ok(_) => {
                        self.reload_all();
                        self.set_ok(format!("Absen pulang tercatat pada pukul {time_str}."));
                    }
                    Err(e) => self.set_err(e),
                }
            }
            Message::PrevPeriodMonth => {
                if self.period_month == 1 {
                    self.period_year -= 1;
                    self.period_month = 12;
                } else {
                    self.period_month -= 1;
                }
                self.reload_all();
            }
            Message::NextPeriodMonth => {
                if self.period_month == 12 {
                    self.period_year += 1;
                    self.period_month = 1;
                } else {
                    self.period_month += 1;
                }
                self.reload_all();
            }

            // Leave / WFH / Sick
            Message::LeaveTypeChanged(lt) => self.leave_type = lt,
            Message::LeaveProjectChanged(opt) => {
                self.leave_project_id = if opt.id.is_empty() {
                    None
                } else {
                    Some(opt.id)
                };
            }
            Message::LeaveStartChanged(v) => self.leave_start = v,
            Message::LeaveEndChanged(v) => self.leave_end = v,
            Message::BumpLeaveStart(delta) => {
                let base = NaiveDate::parse_from_str(self.leave_start.trim(), "%Y-%m-%d")
                    .unwrap_or_else(|_| Local::now().date_naive());
                let next = base + chrono::Duration::days(delta);
                self.leave_start = next.format("%Y-%m-%d").to_string();
                if let Ok(end) = NaiveDate::parse_from_str(self.leave_end.trim(), "%Y-%m-%d") {
                    if end < next {
                        self.leave_end = self.leave_start.clone();
                    }
                }
            }
            Message::BumpLeaveEnd(delta) => {
                let base = NaiveDate::parse_from_str(self.leave_end.trim(), "%Y-%m-%d")
                    .unwrap_or_else(|_| Local::now().date_naive());
                let next = base + chrono::Duration::days(delta);
                self.leave_end = next.format("%Y-%m-%d").to_string();
            }
            Message::LeaveReasonChanged(v) => self.leave_reason = v,
            Message::SubmitLeaveRequest => {
                let start = match NaiveDate::parse_from_str(self.leave_start.trim(), "%Y-%m-%d") {
                    Ok(d) => d,
                    Err(_) => {
                        self.set_err("Format tanggal mulai harus YYYY-MM-DD.");
                        return Task::none();
                    }
                };
                let end = match NaiveDate::parse_from_str(self.leave_end.trim(), "%Y-%m-%d") {
                    Ok(d) => d,
                    Err(_) => {
                        self.set_err("Format tanggal selesai harus YYYY-MM-DD.");
                        return Task::none();
                    }
                };
                match self.repo.submit_leave_request(
                    &self.current_user_id,
                    self.leave_project_id.as_deref(),
                    self.leave_type,
                    start,
                    end,
                    &self.leave_reason,
                ) {
                    Ok(req) => {
                        self.leave_reason.clear();
                        self.reload_all();
                        self.set_ok(format!(
                            "Pengajuan {} ({} hari kerja) terkirim untuk persetujuan Bos/PIC.",
                            req.leave_type.label(),
                            req.working_days
                        ));
                    }
                    Err(e) => self.set_err(e),
                }
            }
            Message::DecideLeave(req_id, status) => {
                let Some(req) = self.leave_requests.iter().find(|r| r.id == req_id).cloned() else {
                    return Task::none();
                };
                if !rbac::can_approve_leave(self.current_user(), &req, &self.projects) {
                    self.set_err("Hanya Bos, Manajemen, atau Penanggung Jawab project terkait yang boleh menyetujui pengajuan ini.");
                    return Task::none();
                }
                let note = if status == ApprovalStatus::Approved {
                    format!("Disetujui oleh {}", self.current_user().name)
                } else {
                    format!("Ditolak oleh {}", self.current_user().name)
                };
                match self
                    .repo
                    .decide_leave_request(&req_id, &self.current_user_id, status, &note)
                {
                    Ok(_) => {
                        self.reload_all();
                        self.set_ok(format!("Status pengajuan diperbarui: {}.", status.label()));
                    }
                    Err(e) => self.set_err(e),
                }
            }

            // Reimburse
            Message::ReimburseCategoryChanged(c) => self.rb_category = c,
            Message::ReimburseProjectChanged(opt) => {
                self.rb_project_id = if opt.id.is_empty() {
                    None
                } else {
                    Some(opt.id)
                };
            }
            Message::ReimburseAmountChanged(v) => self.rb_amount = v,
            Message::ReimburseDateChanged(v) => self.rb_date = v,
            Message::BumpReimburseDate(delta) => {
                let base = NaiveDate::parse_from_str(self.rb_date.trim(), "%Y-%m-%d")
                    .unwrap_or_else(|_| Local::now().date_naive());
                self.rb_date = (base + chrono::Duration::days(delta))
                    .format("%Y-%m-%d")
                    .to_string();
            }
            Message::ReimburseDescChanged(v) => self.rb_desc = v,
            Message::ReimburseReceiptChanged(v) => self.rb_receipt = v,
            Message::SubmitReimburse => {
                let cleaned_num: String = self
                    .rb_amount
                    .chars()
                    .filter(|c| c.is_ascii_digit())
                    .collect();
                let amount: i64 = match cleaned_num.parse() {
                    Ok(v) if v > 0 => v,
                    _ => {
                        self.set_err("Masukkan nominal reimburse yang valid dalam Rupiah.");
                        return Task::none();
                    }
                };
                let date = match NaiveDate::parse_from_str(self.rb_date.trim(), "%Y-%m-%d") {
                    Ok(d) => d,
                    Err(_) => {
                        self.set_err("Format tanggal nota harus YYYY-MM-DD.");
                        return Task::none();
                    }
                };
                match self.repo.submit_reimburse(
                    &self.current_user_id,
                    self.rb_project_id.as_deref(),
                    self.rb_category,
                    amount,
                    date,
                    &self.rb_desc,
                    &self.rb_receipt,
                ) {
                    Ok(_) => {
                        self.rb_amount.clear();
                        self.rb_desc.clear();
                        self.rb_receipt.clear();
                        self.reload_all();
                        self.set_ok("Pengajuan reimburse berhasil dikirim.");
                    }
                    Err(e) => self.set_err(e),
                }
            }
            Message::DecideReimburse(req_id, status) => {
                let Some(req) = self.reimburse_requests.iter().find(|r| r.id == req_id).cloned()
                else {
                    return Task::none();
                };
                let allowed = match status {
                    ApprovalStatus::Paid => rbac::can_mark_reimburse_paid(self.current_user()),
                    _ => rbac::can_approve_reimburse(self.current_user(), &req, &self.projects),
                };
                if !allowed {
                    self.set_err("Kamu tidak memiliki wewenang untuk mengubah status reimburse ini.");
                    return Task::none();
                }
                match self
                    .repo
                    .decide_reimburse(&req_id, &self.current_user_id, status)
                {
                    Ok(_) => {
                        self.reload_all();
                        self.set_ok(format!("Status reimburse diperbarui menjadi {}.", status.label()));
                    }
                    Err(e) => self.set_err(e),
                }
            }

            // HRD Export CSV
            Message::ExportHrdCsv => {
                if !rbac::can_view_hrd_recap(self.current_user().role) {
                    self.set_err("Hanya HRD, Bos, atau Manajemen yang dapat mengekspor rekap.");
                    return Task::none();
                }
                match self
                    .repo
                    .export_hrd_recap_csv(self.period_year, self.period_month)
                {
                    Ok(path) => self.set_ok(format!(
                        "Rekap HRD berhasil diekspor ke: {}",
                        path.display()
                    )),
                    Err(e) => self.set_err(e),
                }
            }
        }
        Task::none()
    }

    pub fn view(&self) -> Element<'_, Message> {
        let p = theme::palette(self.dark_mode);
        let user = self.current_user();

        let topbar = self.view_topbar(p, user);
        let sidebar = self.view_sidebar(p, user);

        let content: Element<'_, Message> = match self.section {
            ActiveSection::Kanban => views::kanban::view(self, p),
            ActiveSection::Attendance => views::attendance::view(self, p),
            ActiveSection::Leave => views::leave::view(self, p),
            ActiveSection::Reimburse => views::reimburse::view(self, p),
            ActiveSection::HrdRecap => views::hrd_recap::view(self, p),
            ActiveSection::Kpi => views::kpi::view(self, p),
        };

        let mut main_col = column![].spacing(10).width(Length::Fill).height(Length::Fill);

        if let Some(msg) = &self.info_banner {
            main_col = main_col.push(
                container(
                    row![
                        text(msg).size(13).color(p.olive_ink),
                        Space::with_width(Length::Fill),
                        button(text("Tutup").size(12))
                            .style(theme::outline_btn(p))
                            .padding([4, 10])
                            .on_press(Message::DismissBanner),
                    ]
                    .align_y(Alignment::Center)
                    .spacing(12),
                )
                .padding([10, 14])
                .width(Length::Fill)
                .style(theme::badge_style(p.olive, p.olive_ink, p.olive)),
            );
        }

        if let Some(err) = &self.error_banner {
            main_col = main_col.push(
                container(
                    row![
                        text(err).size(13).color(p.danger),
                        Space::with_width(Length::Fill),
                        button(text("Tutup").size(12))
                            .style(theme::outline_btn(p))
                            .padding([4, 10])
                            .on_press(Message::DismissBanner),
                    ]
                    .align_y(Alignment::Center)
                    .spacing(12),
                )
                .padding([10, 14])
                .width(Length::Fill)
                .style(theme::warning_box_style(p)),
            );
        }

        main_col = main_col.push(content);

        let body = row![
            sidebar,
            container(main_col)
                .width(Length::Fill)
                .height(Length::Fill)
                .padding(16)
                .style(theme::canvas_style(p)),
        ]
        .height(Length::Fill);

        let base_view: Element<'_, Message> = container(column![topbar, body].height(Length::Fill))
            .width(Length::Fill)
            .height(Length::Fill)
            .style(theme::canvas_style(p))
            .into();

        // Floating ghost card overlay while dragging a card
        if let Some(drag_id) = &self.dragging_card_id {
            if let Some(card) = self.cards.iter().find(|c| &c.id == drag_id) {
                let target_list_name = self
                    .drag_hover_list_id
                    .as_deref()
                    .and_then(|lid| self.lists.iter().find(|l| l.id == lid))
                    .map(|l| format!("Lepas ke: {}", l.title))
                    .unwrap_or_else(|| "Seret ke kolom tujuan (Esc batal)".to_string());

                let ghost_card = container(
                    column![
                        text(&card.title).size(13).color(p.ink),
                        text(target_list_name).size(11).color(p.terracotta),
                    ]
                    .spacing(4),
                )
                .width(Length::Fixed(260.0))
                .padding(10)
                .style(theme::drag_ghost_style(p));

                let x = (self.cursor_pos.x + 14.0).max(8.0);
                let y = (self.cursor_pos.y + 14.0).max(8.0);
                let overlay = container(ghost_card)
                    .width(Length::Fill)
                    .height(Length::Fill)
                    .padding(Padding {
                        top: y,
                        left: x,
                        right: 0.0,
                        bottom: 0.0,
                    });

                return stack![base_view, overlay].into();
            }
        }

        base_view
    }

    fn view_topbar<'a>(&'a self, p: Palette, user: &'a User) -> Element<'a, Message> {
        let user_options: Vec<UserOption> = self
            .users
            .iter()
            .map(|u| UserOption {
                id: u.id.clone(),
                label: format!("{} ({})", u.name, u.role.label()),
            })
            .collect();
        let selected_opt = user_options.iter().find(|o| o.id == user.id).cloned();

        let pending_leaves_for_me = self
            .leave_requests
            .iter()
            .filter(|r| {
                r.status == ApprovalStatus::Pending
                    && rbac::can_approve_leave(user, r, &self.projects)
            })
            .count();

        let pending_rb_for_me = self
            .reimburse_requests
            .iter()
            .filter(|r| {
                r.status == ApprovalStatus::Pending
                    && rbac::can_approve_reimburse(user, r, &self.projects)
            })
            .count();

        let mut bar = row![
            image(self.logo_handle.clone())
                .width(Length::Fixed(32.0))
                .height(Length::Fixed(32.0)),
            column![
                text("KANBAN STUDIO").size(13).font(theme::FONT_BOLD).color(p.ink),
                text(self.config.mode_label()).size(11).color(p.ink_muted),
            ]
            .spacing(1),
            Space::with_width(Length::Fill),
        ]
        .spacing(12)
        .align_y(Alignment::Center);

        if pending_leaves_for_me > 0 {
            bar = bar.push(
                button(
                    text(format!("Persetujuan Cuti/WFH: {pending_leaves_for_me}")).size(12),
                )
                .padding([6, 10])
                .style(theme::primary_btn(p))
                .on_press(Message::SwitchSection(ActiveSection::Leave)),
            );
        }

        if pending_rb_for_me > 0 {
            bar = bar.push(
                button(text(format!("Reimburse Menunggu: {pending_rb_for_me}")).size(12))
                    .padding([6, 10])
                    .style(theme::outline_btn(p))
                    .on_press(Message::SwitchSection(ActiveSection::Reimburse)),
            );
        }

        bar = bar
            .push(text("Akun aktif:").size(12).color(p.ink_muted))
            .push(
                pick_list(user_options, selected_opt, Message::SelectCurrentUser)
                    .padding([6, 10])
                    .text_size(13)
                    .style(theme::studio_pick_list(p))
                    .menu_style(theme::studio_menu(p)),
            )
            .push(
                button(text(if self.dark_mode { "Mode Terang" } else { "Mode Gelap" }).size(12))
                    .padding([7, 12])
                    .style(theme::outline_btn(p))
                    .on_press(Message::ToggleDarkMode),
            );

        container(bar)
            .width(Length::Fill)
            .padding([10, 16])
            .style(theme::surface_style(p, 0.0))
            .into()
    }

    fn view_sidebar<'a>(&'a self, p: Palette, user: &'a User) -> Element<'a, Message> {
        let mut nav = column![
            text("MODUL OPERASIONAL").size(11).color(p.ink_muted),
            nav_item(p, "Papan Tugas", self.section == ActiveSection::Kanban, ActiveSection::Kanban),
            nav_item(p, "Absensi Harian", self.section == ActiveSection::Attendance, ActiveSection::Attendance),
            nav_item(p, "Cuti, WFH & Sakit", self.section == ActiveSection::Leave, ActiveSection::Leave),
            nav_item(p, "Reimburse", self.section == ActiveSection::Reimburse, ActiveSection::Reimburse),
            nav_item(p, "Dashboard KPI", self.section == ActiveSection::Kpi, ActiveSection::Kpi),
        ]
        .spacing(5);

        if rbac::can_view_hrd_recap(user.role) {
            nav = nav.push(nav_item(
                p,
                "Rekap HRD & CSV",
                self.section == ActiveSection::HrdRecap,
                ActiveSection::HrdRecap,
            ));
        }

        let visible = self.visible_projects();
        let mut proj_col = column![
            Space::with_height(12),
            text(format!("WORKSPACE PROJECT ({})", visible.len()))
                .size(11)
                .color(p.ink_muted),
        ]
        .spacing(5);

        for proj in visible {
            let active = self.section == ActiveSection::Kanban && self.active_project_id == proj.id;
            let pic_name = self.user_name(&proj.pic_user_id);
            proj_col = proj_col.push(
                button(
                    column![
                        text(&proj.name).size(13),
                        text(format!("PIC: {pic_name}")).size(11).color(p.ink_muted),
                    ]
                    .spacing(1),
                )
                .width(Length::Fill)
                .padding([8, 10])
                .style(theme::nav_btn(p, active))
                .on_press(Message::SelectProject(proj.id.clone())),
            );
        }

        let remaining_leave = (user.annual_leave_quota - self.annual_leave_used_self).max(0);
        let footer = container(
            column![
                text(format!("{} ({})", user.name, user.role.label()))
                    .size(12)
                    .color(p.ink),
                text(format!(
                    "Sisa cuti {}: {remaining_leave}/{} hari",
                    self.period_year, user.annual_leave_quota
                ))
                .size(11)
                .color(p.ink_muted),
                text(if self.config.is_supabase_configured() {
                    "Supabase: Terkonfigurasi"
                } else {
                    "DB: SQLite lokal siap pakai"
                })
                .size(11)
                .color(p.ink_muted),
            ]
            .spacing(3),
        )
        .width(Length::Fill)
        .padding(10)
        .style(theme::recessed_style(p, 8.0));

        container(
            column![
                scrollable(column![nav, proj_col].spacing(6))
                    .height(Length::Fill)
                    .style(theme::studio_scrollable(p)),
                footer,
            ]
            .spacing(12)
            .height(Length::Fill),
        )
        .width(Length::Fixed(240.0))
        .height(Length::Fill)
        .padding(12)
        .style(theme::surface_style(p, 0.0))
        .into()
    }
}

fn nav_item<'a>(
    p: Palette,
    label: &'a str,
    active: bool,
    target: ActiveSection,
) -> Element<'a, Message> {
    button(text(label).size(13))
        .width(Length::Fill)
        .padding([9, 12])
        .style(theme::nav_btn(p, active))
        .on_press(Message::SwitchSection(target))
        .into()
}
