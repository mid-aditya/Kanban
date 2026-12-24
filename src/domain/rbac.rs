use crate::domain::models::{LeaveRequest, Project, ReimburseRequest, Role, User};

/// Bos dan Manajemen (Rizal, Chandra, Yoan) memiliki kewenangan puncak setara Bos.
pub fn is_executive(role: Role) -> bool {
    matches!(role, Role::Boss | Role::Management)
}

/// Siapa saja yang dapat ditunjuk sebagai Penanggung Jawab (PIC) Project:
/// Bos, Manajemen, atau PM/Support (bukan hanya PM).
pub fn can_be_project_pic(role: Role) -> bool {
    matches!(role, Role::Boss | Role::Management | Role::PmSupport)
}

/// Melihat semua project di perusahaan (Bos, Manajemen, HRD untuk rekap).
pub fn can_view_all_projects(role: Role) -> bool {
    matches!(role, Role::Boss | Role::Management | Role::Hrd)
}

/// Membuat project baru dan menunjuk PIC.
pub fn can_create_project(role: Role) -> bool {
    matches!(role, Role::Boss | Role::Management | Role::PmSupport)
}

/// Mengelola daftar kolom & batas WIP di sebuah project.
pub fn can_manage_lists(user: &User, project: &Project) -> bool {
    is_executive(user.role)
        || project.pic_user_id == user.id
        || matches!(user.role, Role::PmSupport)
}

/// Mengedit & memindahkan kartu task di project.
/// HRD fokus pada rekap sehingga read-only terhadap struktur task.
pub fn can_edit_tasks(user: &User, project: &Project) -> bool {
    if matches!(user.role, Role::Hrd) {
        return false;
    }
    is_executive(user.role)
        || project.pic_user_id == user.id
        || project.member_ids.iter().any(|m| m == &user.id)
}

/// Persetujuan Cuti / WFH / Sakit:
/// Boleh disetujui oleh Bos/Manajemen (setara Bos), ATAU Penanggung Jawab (PIC) project
/// terkait (jika bukan pengajuan milik dirinya sendiri).
pub fn can_approve_leave(approver: &User, req: &LeaveRequest, projects: &[Project]) -> bool {
    if approver.id == req.user_id {
        return false;
    }
    if is_executive(approver.role) {
        return true;
    }
    // Cek jika request terkait project tertentu dan approver adalah PIC-nya
    if let Some(pid) = &req.project_id {
        if projects
            .iter()
            .any(|p| &p.id == pid && p.pic_user_id == approver.id)
        {
            return true;
        }
    }
    // Atau approver adalah PIC dari project mana pun tempat pemohon menjadi anggota
    projects.iter().any(|p| {
        p.pic_user_id == approver.id && p.member_ids.iter().any(|m| m == &req.user_id)
    })
}

/// Persetujuan klaim Reimburse: Bos, Manajemen, atau PIC project terkait.
pub fn can_approve_reimburse(
    approver: &User,
    req: &ReimburseRequest,
    projects: &[Project],
) -> bool {
    if approver.id == req.user_id {
        return false;
    }
    if is_executive(approver.role) {
        return true;
    }
    if let Some(pid) = &req.project_id {
        return projects
            .iter()
            .any(|p| &p.id == pid && p.pic_user_id == approver.id);
    }
    false
}

/// Menandai reimburse sudah dibayarkan: Bos, Manajemen, atau HRD (Dini).
pub fn can_mark_reimburse_paid(user: &User) -> bool {
    matches!(user.role, Role::Boss | Role::Management | Role::Hrd)
}

/// Akses menu Rekap HRD & Export CSV.
pub fn can_view_hrd_recap(role: Role) -> bool {
    matches!(role, Role::Boss | Role::Management | Role::Hrd)
}

/// Akses penuh Dashboard KPI perusahaan (Bos, Manajemen, HRD, PM/Support).
/// Programmer tetap bisa melihat KPI miliknya sendiri dan ringkasan project yang diikuti.
pub fn can_view_company_kpi(role: Role) -> bool {
    matches!(
        role,
        Role::Boss | Role::Management | Role::Hrd | Role::PmSupport
    )
}
