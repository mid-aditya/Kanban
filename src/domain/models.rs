use chrono::{NaiveDate, NaiveDateTime};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum Role {
    Boss,
    Management,
    Hrd,
    PmSupport,
    Programmer,
}

impl Role {
    pub fn as_str(&self) -> &'static str {
        match self {
            Role::Boss => "boss",
            Role::Management => "management",
            Role::Hrd => "hrd",
            Role::PmSupport => "pm_support",
            Role::Programmer => "programmer",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "boss" => Role::Boss,
            "management" => Role::Management,
            "hrd" => Role::Hrd,
            "pm_support" => Role::PmSupport,
            _ => Role::Programmer,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            Role::Boss => "Bos",
            Role::Management => "Manajemen",
            Role::Hrd => "HRD",
            Role::PmSupport => "PM & Support",
            Role::Programmer => "Programmer",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct User {
    pub id: String,
    pub name: String,
    pub email: String,
    pub role: Role,
    pub annual_leave_quota: i32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Project {
    pub id: String,
    pub name: String,
    pub description: String,
    /// Penanggung jawab project (bisa Bos, Manajemen, atau PM/Support)
    pub pic_user_id: String,
    pub accent_hex: String,
    pub is_archived: bool,
    pub member_ids: Vec<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum Priority {
    None,
    Low,
    Medium,
    High,
    Urgent,
}

impl Priority {
    pub const ALL: [Priority; 5] = [
        Priority::None,
        Priority::Low,
        Priority::Medium,
        Priority::High,
        Priority::Urgent,
    ];

    pub fn as_str(&self) -> &'static str {
        match self {
            Priority::None => "none",
            Priority::Low => "low",
            Priority::Medium => "medium",
            Priority::High => "high",
            Priority::Urgent => "urgent",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "low" => Priority::Low,
            "medium" => Priority::Medium,
            "high" => Priority::High,
            "urgent" => Priority::Urgent,
            _ => Priority::None,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            Priority::None => "Tanpa",
            Priority::Low => "Rendah",
            Priority::Medium => "Sedang",
            Priority::High => "Tinggi",
            Priority::Urgent => "Mendesak",
        }
    }

    pub fn weight(&self) -> u8 {
        match self {
            Priority::Urgent => 4,
            Priority::High => 3,
            Priority::Medium => 2,
            Priority::Low => 1,
            Priority::None => 0,
        }
    }
}

impl std::fmt::Display for Priority {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.label())
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TaskList {
    pub id: String,
    pub project_id: String,
    pub title: String,
    pub position: i32,
    pub wip_limit: Option<i32>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ChecklistItem {
    pub id: String,
    pub card_id: String,
    pub title: String,
    pub is_done: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CardComment {
    pub id: String,
    pub card_id: String,
    pub user_id: String,
    pub body: String,
    pub created_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TaskCard {
    pub id: String,
    pub project_id: String,
    pub list_id: String,
    pub title: String,
    pub description: String,
    pub priority: Priority,
    pub assignee_id: Option<String>,
    pub due_date: Option<NaiveDate>,
    pub is_completed: bool,
    pub completed_at: Option<NaiveDateTime>,
    pub label: String,
    pub attachment_url: String,
    pub position: i32,
    pub checklist: Vec<ChecklistItem>,
    pub comments: Vec<CardComment>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum WorkMode {
    Wfo,
    Wfh,
    OnSiteClient,
}

impl WorkMode {
    pub const ALL: [WorkMode; 3] = [WorkMode::Wfo, WorkMode::Wfh, WorkMode::OnSiteClient];

    pub fn as_str(&self) -> &'static str {
        match self {
            WorkMode::Wfo => "wfo",
            WorkMode::Wfh => "wfh",
            WorkMode::OnSiteClient => "client",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "wfh" => WorkMode::Wfh,
            "client" => WorkMode::OnSiteClient,
            _ => WorkMode::Wfo,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            WorkMode::Wfo => "WFO (Kantor)",
            WorkMode::Wfh => "WFH (Rumah)",
            WorkMode::OnSiteClient => "Kunjungan Klien",
        }
    }
}

impl std::fmt::Display for WorkMode {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.label())
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AttendanceRecord {
    pub id: String,
    pub user_id: String,
    pub date: NaiveDate,
    pub work_mode: WorkMode,
    pub check_in: String,
    pub check_out: Option<String>,
    pub note: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LeaveType {
    AnnualLeave,
    Wfh,
    Sick,
}

impl LeaveType {
    pub const ALL: [LeaveType; 3] = [LeaveType::AnnualLeave, LeaveType::Wfh, LeaveType::Sick];

    pub fn as_str(&self) -> &'static str {
        match self {
            LeaveType::AnnualLeave => "cuti",
            LeaveType::Wfh => "wfh",
            LeaveType::Sick => "sakit",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "wfh" => LeaveType::Wfh,
            "sakit" => LeaveType::Sick,
            _ => LeaveType::AnnualLeave,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            LeaveType::AnnualLeave => "Cuti Tahunan",
            LeaveType::Wfh => "Pengajuan WFH",
            LeaveType::Sick => "Izin Sakit",
        }
    }

    /// Hanya Cuti Tahunan yang memotong jatah 12 hari per tahun.
    pub fn deducts_annual_quota(&self) -> bool {
        matches!(self, LeaveType::AnnualLeave)
    }
}

impl std::fmt::Display for LeaveType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.label())
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ApprovalStatus {
    Pending,
    Approved,
    Rejected,
    Paid,
}

impl ApprovalStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            ApprovalStatus::Pending => "pending",
            ApprovalStatus::Approved => "approved",
            ApprovalStatus::Rejected => "rejected",
            ApprovalStatus::Paid => "paid",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "approved" => ApprovalStatus::Approved,
            "rejected" => ApprovalStatus::Rejected,
            "paid" => ApprovalStatus::Paid,
            _ => ApprovalStatus::Pending,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            ApprovalStatus::Pending => "Menunggu",
            ApprovalStatus::Approved => "Disetujui",
            ApprovalStatus::Rejected => "Ditolak",
            ApprovalStatus::Paid => "Dibayar",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct LeaveRequest {
    pub id: String,
    pub user_id: String,
    pub project_id: Option<String>,
    pub leave_type: LeaveType,
    pub start_date: NaiveDate,
    pub end_date: NaiveDate,
    pub working_days: i32,
    pub reason: String,
    pub status: ApprovalStatus,
    pub decided_by: Option<String>,
    pub decision_note: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ReimburseCategory {
    Transport,
    Meals,
    Equipment,
    Software,
    ClientMeeting,
    Other,
}

impl ReimburseCategory {
    pub const ALL: [ReimburseCategory; 6] = [
        ReimburseCategory::Transport,
        ReimburseCategory::Meals,
        ReimburseCategory::Equipment,
        ReimburseCategory::Software,
        ReimburseCategory::ClientMeeting,
        ReimburseCategory::Other,
    ];

    pub fn as_str(&self) -> &'static str {
        match self {
            ReimburseCategory::Transport => "transport",
            ReimburseCategory::Meals => "meals",
            ReimburseCategory::Equipment => "equipment",
            ReimburseCategory::Software => "software",
            ReimburseCategory::ClientMeeting => "client_meeting",
            ReimburseCategory::Other => "other",
        }
    }

    pub fn from_str(s: &str) -> Self {
        match s {
            "transport" => ReimburseCategory::Transport,
            "meals" => ReimburseCategory::Meals,
            "equipment" => ReimburseCategory::Equipment,
            "software" => ReimburseCategory::Software,
            "client_meeting" => ReimburseCategory::ClientMeeting,
            _ => ReimburseCategory::Other,
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            ReimburseCategory::Transport => "Transportasi",
            ReimburseCategory::Meals => "Konsumsi / Lembur",
            ReimburseCategory::Equipment => "Peralatan Kerja",
            ReimburseCategory::Software => "Lisensi & Cloud",
            ReimburseCategory::ClientMeeting => "Pertemuan Klien",
            ReimburseCategory::Other => "Lainnya",
        }
    }
}

impl std::fmt::Display for ReimburseCategory {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.label())
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReimburseRequest {
    pub id: String,
    pub user_id: String,
    pub project_id: Option<String>,
    pub category: ReimburseCategory,
    pub amount_idr: i64,
    pub expense_date: NaiveDate,
    pub description: String,
    pub receipt_url: String,
    pub status: ApprovalStatus,
    pub decided_by: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NationalHoliday {
    pub date: NaiveDate,
    pub name: &'static str,
}

#[derive(Debug, Clone, PartialEq)]
pub struct ProjectKpi {
    pub project_id: String,
    pub project_name: String,
    pub pic_name: String,
    pub total_cards: usize,
    pub completed_cards: usize,
    pub overdue_cards: usize,
    pub over_wip_lists: usize,
}

#[derive(Debug, Clone, PartialEq)]
pub struct MemberKpi {
    pub user_id: String,
    pub name: String,
    pub role: Role,
    pub assigned_cards: usize,
    pub completed_cards: usize,
    pub on_time_completed: usize,
    pub overdue_cards: usize,
    pub attendance_days_month: usize,
    pub annual_leave_used: i32,
    pub annual_leave_remaining: i32,
}

#[derive(Debug, Clone, PartialEq)]
pub struct HrdRecapRow {
    pub user_id: String,
    pub name: String,
    pub role: Role,
    pub wfo_days: usize,
    pub wfh_days: usize,
    pub client_days: usize,
    pub annual_leave_used: i32,
    pub annual_leave_remaining: i32,
    pub approved_wfh_days: i32,
    pub approved_sick_days: i32,
    pub reimburse_approved_idr: i64,
    pub reimburse_paid_idr: i64,
}
