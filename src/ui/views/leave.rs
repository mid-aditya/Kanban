use chrono::NaiveDate;
use iced::widget::{button, column, container, pick_list, row, scrollable, text, text_input, Space};
use iced::{Alignment, Element, Length};

use crate::domain::holidays::{count_working_days, indonesian_holidays, ANNUAL_LEAVE_MAX_DAYS};
use crate::domain::models::{ApprovalStatus, LeaveType};
use crate::domain::rbac;
use crate::ui::app::{KanbanApp, Message, ProjectOption};
use crate::ui::theme::{self, Palette};

pub fn view<'a>(app: &'a KanbanApp, p: Palette) -> Element<'a, Message> {
    let user = app.current_user();
    let used = app.annual_leave_used_self;
    let remaining = (user.annual_leave_quota - used).max(0);

    // Live working days preview
    let preview_days = match (
        NaiveDate::parse_from_str(app.leave_start.trim(), "%Y-%m-%d"),
        NaiveDate::parse_from_str(app.leave_end.trim(), "%Y-%m-%d"),
    ) {
        (Ok(s), Ok(e)) => match count_working_days(s, e) {
            Ok(d) => format!("{d} hari kerja (Sabtu, Minggu & tanggal merah otomatis dilewati)"),
            Err(err) => err,
        },
        _ => "Isi tanggal dengan format YYYY-MM-DD".to_string(),
    };

    let header = container(
        row![
            column![
                text("Pengajuan Cuti, WFH & Sakit").size(22).font(theme::FONT_BOLD).color(p.ink),
                text("Persetujuan dilakukan oleh Bos, Manajemen, atau Penanggung Jawab (PIC) Project.")
                    .size(12)
                    .color(p.ink_muted),
            ]
            .spacing(2),
            Space::with_width(Length::Fill),
            container(
                column![
                    text(format!("Jatah Cuti Tahunan {}", app.period_year))
                        .size(11)
                        .color(p.ink_muted),
                    text(format!("Sisa {remaining} / {ANNUAL_LEAVE_MAX_DAYS} hari (terpakai {used})"))
                        .size(14)
                        .color(if remaining <= 2 { p.danger } else { p.ink }),
                ]
                .spacing(2),
            )
            .padding([8, 14])
            .style(theme::recessed_style(p, 8.0)),
        ]
        .align_y(Alignment::Center)
        .spacing(12),
    )
    .width(Length::Fill)
    .padding([12, 16])
    .style(theme::surface_style(p, 10.0));

    // Form pengajuan
    let mut proj_options = vec![ProjectOption {
        id: String::new(),
        name: "Umum (Persetujuan Bos/Manajemen)".to_string(),
    }];
    for pr in &app.projects {
        proj_options.push(ProjectOption {
            id: pr.id.clone(),
            name: format!("{} (PIC: {})", pr.name, app.user_name(&pr.pic_user_id)),
        });
    }
    let selected_proj = proj_options
        .iter()
        .find(|o| app.leave_project_id.as_deref().unwrap_or("") == o.id.as_str())
        .cloned();

    let form = container(
        column![
            text("Buat Pengajuan Baru").size(15).color(p.ink),
            row![
                column![
                    text("Jenis Pengajuan").size(11).color(p.ink_muted),
                    pick_list(
                        LeaveType::ALL.as_slice(),
                        Some(app.leave_type),
                        Message::LeaveTypeChanged,
                    )
                    .padding(8)
                    .text_size(13)
                    .width(Length::Fill)
                    .style(theme::studio_pick_list(p))
                    .menu_style(theme::studio_menu(p)),
                ]
                .spacing(4)
                .width(Length::FillPortion(2)),
                column![
                    text("Project Terkait (untuk Approval PIC)").size(11).color(p.ink_muted),
                    pick_list(proj_options, selected_proj, Message::LeaveProjectChanged)
                        .padding(8)
                        .text_size(13)
                        .width(Length::Fill)
                        .style(theme::studio_pick_list(p))
                        .menu_style(theme::studio_menu(p)),
                ]
                .spacing(4)
                .width(Length::FillPortion(3)),
                column![
                    text("Tanggal Mulai").size(11).color(p.ink_muted),
                    row![
                        button(text("-").size(12))
                            .padding([7, 8])
                            .style(theme::outline_btn(p))
                            .on_press(Message::BumpLeaveStart(-1)),
                        text_input("YYYY-MM-DD", &app.leave_start)
                            .on_input(Message::LeaveStartChanged)
                            .padding(8)
                            .width(Length::Fixed(108.0))
                            .style(theme::studio_input(p)),
                        button(text("+").size(12))
                            .padding([7, 8])
                            .style(theme::outline_btn(p))
                            .on_press(Message::BumpLeaveStart(1)),
                    ]
                    .spacing(4),
                ]
                .spacing(4),
                column![
                    text("Tanggal Selesai").size(11).color(p.ink_muted),
                    row![
                        button(text("-").size(12))
                            .padding([7, 8])
                            .style(theme::outline_btn(p))
                            .on_press(Message::BumpLeaveEnd(-1)),
                        text_input("YYYY-MM-DD", &app.leave_end)
                            .on_input(Message::LeaveEndChanged)
                            .padding(8)
                            .width(Length::Fixed(108.0))
                            .style(theme::studio_input(p)),
                        button(text("+").size(12))
                            .padding([7, 8])
                            .style(theme::outline_btn(p))
                            .on_press(Message::BumpLeaveEnd(1)),
                    ]
                    .spacing(4),
                ]
                .spacing(4),
            ]
            .spacing(8),
            text(format!("Estimasi durasi: {preview_days}"))
                .size(12)
                .color(p.terracotta),
            row![
                text_input("Alasan pengajuan (wajib diisi)...", &app.leave_reason)
                    .on_input(Message::LeaveReasonChanged)
                    .on_submit(Message::SubmitLeaveRequest)
                    .padding([8, 12])
                    .width(Length::Fill)
                    .style(theme::studio_input(p)),
                button(text("Kirim Pengajuan").size(13))
                    .padding([9, 16])
                    .style(theme::primary_btn(p))
                    .on_press(Message::SubmitLeaveRequest),
            ]
            .spacing(8)
            .align_y(Alignment::Center),
        ]
        .spacing(8),
    )
    .width(Length::Fill)
    .padding(14)
    .style(theme::surface_style(p, 10.0));

    // Daftar pengajuan
    let mut req_col = column![
        text(format!(
            "Daftar Pengajuan Tahun {} ({} total)",
            app.period_year,
            app.leave_requests.len()
        ))
        .size(14)
        .color(p.ink),
    ]
    .spacing(8);

    if app.leave_requests.is_empty() {
        req_col = req_col.push(
            container(text("Belum ada pengajuan cuti, WFH, atau sakit pada tahun ini.").size(13).color(p.ink_muted))
                .width(Length::Fill)
                .padding(16)
                .style(theme::surface_style(p, 8.0)),
        );
    } else {
        for req in &app.leave_requests {
            let can_decide = req.status == ApprovalStatus::Pending
                && rbac::can_approve_leave(user, req, &app.projects);
            let proj_label = req
                .project_id
                .as_deref()
                .and_then(|pid| app.projects.iter().find(|pr| pr.id == pid))
                .map(|pr| format!("Project: {} (PIC: {})", pr.name, app.user_name(&pr.pic_user_id)))
                .unwrap_or_else(|| "Project: Umum".to_string());

            let (st_bg, st_fg) = match req.status {
                ApprovalStatus::Approved | ApprovalStatus::Paid => (p.olive, p.olive_ink),
                ApprovalStatus::Rejected => (p.danger_bg, p.danger),
                ApprovalStatus::Pending => (p.recessed, p.ink),
            };

            let mut top_row = row![
                text(app.user_name(&req.user_id)).size(14).color(p.ink),
                container(text(req.leave_type.label()).size(11).color(p.ink))
                    .padding([3, 8])
                    .style(theme::badge_style(p.recessed, p.ink, p.border_subtle)),
                container(text(req.status.label()).size(11).color(st_fg))
                    .padding([3, 8])
                    .style(theme::badge_style(st_bg, st_fg, st_bg)),
                Space::with_width(Length::Fill),
                text(format!(
                    "{} s/d {} ({} hari kerja)",
                    req.start_date.format("%Y-%m-%d"),
                    req.end_date.format("%Y-%m-%d"),
                    req.working_days
                ))
                .size(12)
                .color(p.ink_muted),
            ]
            .spacing(8)
            .align_y(Alignment::Center);

            if can_decide {
                top_row = top_row
                    .push(
                        button(text("Setujui").size(12))
                            .padding([5, 10])
                            .style(theme::olive_btn(p))
                            .on_press(Message::DecideLeave(req.id.clone(), ApprovalStatus::Approved)),
                    )
                    .push(
                        button(text("Tolak").size(12))
                            .padding([5, 10])
                            .style(theme::danger_btn(p))
                            .on_press(Message::DecideLeave(req.id.clone(), ApprovalStatus::Rejected)),
                    );
            }

            let mut card_inner = column![
                top_row,
                text(format!("{proj_label}  |  Alasan: {}", req.reason))
                    .size(12)
                    .color(p.ink_muted),
            ]
            .spacing(4);

            if let Some(decider) = &req.decided_by {
                card_inner = card_inner.push(
                    text(format!(
                        "Keputusan oleh {}: {}",
                        app.user_name(decider),
                        if req.decision_note.is_empty() {
                            req.status.label()
                        } else {
                            &req.decision_note
                        }
                    ))
                    .size(11)
                    .color(p.ink_muted),
                );
            }

            req_col = req_col.push(
                container(card_inner)
                    .width(Length::Fill)
                    .padding(12)
                    .style(theme::surface_style(p, 8.0)),
            );
        }
    }

    // Daftar tanggal merah nasional tahun aktif
    let holidays = indonesian_holidays(app.period_year);
    let mut hol_col = column![
        text(format!("Tanggal Merah Nasional {}", app.period_year))
            .size(14)
            .color(p.ink),
        text("Otomatis dilewati saat menghitung hari kerja cuti.")
            .size(11)
            .color(p.ink_muted),
    ]
    .spacing(5);

    for h in holidays {
        hol_col = hol_col.push(
            container(
                row![
                    text(h.date.format("%d %b").to_string())
                        .size(11)
                        .color(p.danger)
                        .width(Length::Fixed(52.0)),
                    text(h.name).size(12).color(p.ink),
                ]
                .spacing(6),
            )
            .width(Length::Fill)
            .padding([6, 8])
            .style(theme::surface_style(p, 6.0)),
        );
    }

    column![
        header,
        form,
        row![
            scrollable(req_col)
                .height(Length::Fill)
                .width(Length::FillPortion(2))
                .style(theme::studio_scrollable(p)),
            container(
                scrollable(hol_col)
                    .height(Length::Fill)
                    .style(theme::studio_scrollable(p)),
            )
                .width(Length::Fixed(290.0))
                .height(Length::Fill)
                .padding(12)
                .style(theme::recessed_style(p, 10.0)),
        ]
        .spacing(12)
        .height(Length::Fill),
    ]
    .spacing(12)
    .height(Length::Fill)
    .into()
}
