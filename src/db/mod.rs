pub mod sqlite;
pub mod supabase_sync;

use chrono::NaiveDate;
use crate::domain::models::*;

/// Abstraksi penyimpanan data sehingga aplikasi Iced tidak terikat langsung pada SQLite.
/// Nanti saat pindah ke Supabase (PostgreSQL + RLS) atau Server LAN Kantor (Axum),
/// cukup tambahkan implementasi trait ini tanpa mengubah kode UI.
pub trait DataRepository {
    fn list_users(&self) -> Result<Vec<User>, String>;
    fn list_projects(&self) -> Result<Vec<Project>, String>;
    fn create_project(
        &self,
        name: &str,
        description: &str,
        pic_user_id: &str,
        accent_hex: &str,
        member_ids: &[String],
    ) -> Result<Project, String>;

    fn list_task_lists(&self, project_id: &str) -> Result<Vec<TaskList>, String>;
    fn create_task_list(
        &self,
        project_id: &str,
        title: &str,
        wip_limit: Option<i32>,
    ) -> Result<TaskList, String>;
    fn update_list_wip(&self, list_id: &str, wip_limit: Option<i32>) -> Result<(), String>;

    fn list_cards(&self, project_id: &str) -> Result<Vec<TaskCard>, String>;
    fn list_all_cards(&self) -> Result<Vec<TaskCard>, String>;
    fn create_card(
        &self,
        project_id: &str,
        list_id: &str,
        title: &str,
        priority: Priority,
        assignee_id: Option<&str>,
        due_date: Option<NaiveDate>,
        label: &str,
    ) -> Result<TaskCard, String>;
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
    ) -> Result<(), String>;
    fn move_card(&self, card_id: &str, dest_list_id: &str) -> Result<(), String>;
    fn move_card_to_position(
        &self,
        card_id: &str,
        dest_list_id: &str,
        before_card_id: Option<&str>,
    ) -> Result<(), String>;
    fn toggle_card_complete(&self, card_id: &str, is_completed: bool) -> Result<(), String>;
    fn delete_card(&self, card_id: &str) -> Result<(), String>;

    fn add_checklist_item(&self, card_id: &str, title: &str) -> Result<ChecklistItem, String>;
    fn toggle_checklist_item(&self, item_id: &str, is_done: bool) -> Result<(), String>;
    fn delete_checklist_item(&self, item_id: &str) -> Result<(), String>;

    fn add_comment(&self, card_id: &str, user_id: &str, body: &str) -> Result<CardComment, String>;
    fn delete_comment(&self, comment_id: &str, actor_user_id: &str) -> Result<(), String>;

    fn list_attendance(&self, year: i32, month: u32) -> Result<Vec<AttendanceRecord>, String>;
    fn check_in(
        &self,
        user_id: &str,
        date: NaiveDate,
        work_mode: WorkMode,
        time_str: &str,
        note: &str,
    ) -> Result<AttendanceRecord, String>;
    fn check_out(&self, user_id: &str, date: NaiveDate, time_str: &str) -> Result<(), String>;

    fn list_leave_requests(&self, year: i32) -> Result<Vec<LeaveRequest>, String>;
    fn annual_leave_used(&self, user_id: &str, year: i32) -> Result<i32, String>;
    fn submit_leave_request(
        &self,
        user_id: &str,
        project_id: Option<&str>,
        leave_type: LeaveType,
        start_date: NaiveDate,
        end_date: NaiveDate,
        reason: &str,
    ) -> Result<LeaveRequest, String>;
    fn decide_leave_request(
        &self,
        request_id: &str,
        approver_id: &str,
        status: ApprovalStatus,
        note: &str,
    ) -> Result<(), String>;

    fn list_reimburse_requests(&self) -> Result<Vec<ReimburseRequest>, String>;
    fn submit_reimburse(
        &self,
        user_id: &str,
        project_id: Option<&str>,
        category: ReimburseCategory,
        amount_idr: i64,
        expense_date: NaiveDate,
        description: &str,
        receipt_url: &str,
    ) -> Result<ReimburseRequest, String>;
    fn decide_reimburse(
        &self,
        request_id: &str,
        approver_id: &str,
        status: ApprovalStatus,
    ) -> Result<(), String>;
}
