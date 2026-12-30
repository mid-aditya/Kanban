use iced::widget::{button, column, container, pick_list, row, scrollable, text, text_input, Space};
use iced::{Alignment, Element, Length};

use crate::domain::models::{ApprovalStatus, ReimburseCategory};
use crate::domain::rbac;
use crate::ui::app::{KanbanApp, Message, ProjectOption};
use crate::ui::theme::{self, format_idr, Palette};

pub fn view<'a>(app: &'a KanbanApp, p: Palette) -> Element<'a, Message> {
    let user = app.current_user();

    let total_pending: i64 = app
        .reimburse_requests
        .iter()
        .filter(|r| r.status == ApprovalStatus::Pending)
        .map(|r| r.amount_idr)
        .sum();
    let total_approved: i64 = app
        .reimburse_requests
        .iter()
        .filter(|r| r.status == ApprovalStatus::Approved)
        .map(|r| r.amount_idr)
        .sum();
    let total_paid: i64 = app
        .reimburse_requests
        .iter()
        .filter(|r| r.status == ApprovalStatus::Paid)
        .map(|r| r.amount_idr)
        .sum();

    let header = container(
        row![
            column![
                text("Pengajuan & Persetujuan Reimburse").size(22).font(theme::FONT_BOLD).color(p.ink),
                text("Simpan bukti nota di Google Drive, tempel tautannya di sini untuk diverifikasi.")
                    .size(12)
                    .color(p.ink_muted),
            ]
            .spacing(2),
            Space::with_width(Length::Fill),
            stat_pill(p, "Menunggu", format_idr(total_pending)),
            stat_pill(p, "Disetujui (Siap Bayar)", format_idr(total_approved)),
            stat_pill(p, "Sudah Dibayar", format_idr(total_paid)),
        ]
        .spacing(10)
        .align_y(Alignment::Center),
    )
    .width(Length::Fill)
    .padding([12, 16])
    .style(theme::surface_style(p, 10.0));

    let mut proj_options = vec![ProjectOption {
        id: String::new(),
        name: "Operasional Kantor Umum".to_string(),
    }];
    for pr in &app.projects {
        proj_options.push(ProjectOption {
            id: pr.id.clone(),
            name: pr.name.clone(),
        });
    }
    let selected_proj = proj_options
        .iter()
        .find(|o| app.rb_project_id.as_deref().unwrap_or("") == o.id.as_str())
        .cloned();

    let form = container(
        column![
            text("Ajukan Klaim Reimburse Baru").size(15).color(p.ink),
            row![
                column![
                    text("Kategori").size(11).color(p.ink_muted),
                    pick_list(
                        ReimburseCategory::ALL.as_slice(),
                        Some(app.rb_category),
                        Message::ReimburseCategoryChanged,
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
                    text("Project Terkait").size(11).color(p.ink_muted),
                    pick_list(proj_options, selected_proj, Message::ReimburseProjectChanged)
                        .padding(8)
                        .text_size(13)
                        .width(Length::Fill)
                        .style(theme::studio_pick_list(p))
                        .menu_style(theme::studio_menu(p)),
                ]
                .spacing(4)
                .width(Length::FillPortion(2)),
                column![
                    text("Nominal (Rp)").size(11).color(p.ink_muted),
                    text_input("Contoh: 150000", &app.rb_amount)
                        .on_input(Message::ReimburseAmountChanged)
                        .padding(8)
                        .style(theme::studio_input(p)),
                ]
                .spacing(4)
                .width(Length::Fixed(140.0)),
                column![
                    text("Tanggal Nota").size(11).color(p.ink_muted),
                    row![
                        button(text("-").size(12))
                            .padding([7, 8])
                            .style(theme::outline_btn(p))
                            .on_press(Message::BumpReimburseDate(-1)),
                        text_input("YYYY-MM-DD", &app.rb_date)
                            .on_input(Message::ReimburseDateChanged)
                            .padding(8)
                            .width(Length::Fixed(108.0))
                            .style(theme::studio_input(p)),
                        button(text("+").size(12))
                            .padding([7, 8])
                            .style(theme::outline_btn(p))
                            .on_press(Message::BumpReimburseDate(1)),
                    ]
                    .spacing(4),
                ]
                .spacing(4),
            ]
            .spacing(8),
            row![
                text_input("Keterangan pengeluaran...", &app.rb_desc)
                    .on_input(Message::ReimburseDescChanged)
                    .padding(8)
                    .width(Length::FillPortion(2))
                    .style(theme::studio_input(p)),
                text_input("Tautan bukti nota (Google Drive)...", &app.rb_receipt)
                    .on_input(Message::ReimburseReceiptChanged)
                    .padding(8)
                    .width(Length::FillPortion(2))
                    .style(theme::studio_input(p)),
                button(text("Ajukan Reimburse").size(13))
                    .padding([9, 16])
                    .style(theme::primary_btn(p))
                    .on_press(Message::SubmitReimburse),
            ]
            .spacing(8)
            .align_y(Alignment::Center),
        ]
        .spacing(8),
    )
    .width(Length::Fill)
    .padding(14)
    .style(theme::surface_style(p, 10.0));

    let mut list_col = column![
        text(format!("Daftar Klaim ({} pengajuan)", app.reimburse_requests.len()))
            .size(14)
            .color(p.ink),
    ]
    .spacing(8);

    if app.reimburse_requests.is_empty() {
        list_col = list_col.push(
            container(text("Belum ada klaim reimburse yang diajukan.").size(13).color(p.ink_muted))
                .width(Length::Fill)
                .padding(18)
                .style(theme::surface_style(p, 8.0)),
        );
    } else {
        for req in &app.reimburse_requests {
            let can_approve = req.status == ApprovalStatus::Pending
                && rbac::can_approve_reimburse(user, req, &app.projects);
            let can_pay = req.status == ApprovalStatus::Approved
                && rbac::can_mark_reimburse_paid(user);

            let (st_bg, st_fg) = match req.status {
                ApprovalStatus::Paid => (p.olive, p.olive_ink),
                ApprovalStatus::Approved => (p.ink, p.canvas),
                ApprovalStatus::Rejected => (p.danger_bg, p.danger),
                ApprovalStatus::Pending => (p.recessed, p.ink),
            };

            let mut top = row![
                text(app.user_name(&req.user_id)).size(14).color(p.ink),
                container(text(req.category.label()).size(11).color(p.ink))
                    .padding([3, 8])
                    .style(theme::badge_style(p.recessed, p.ink, p.border_subtle)),
                container(text(req.status.label()).size(11).color(st_fg))
                    .padding([3, 8])
                    .style(theme::badge_style(st_bg, st_fg, st_bg)),
                Space::with_width(Length::Fill),
                text(format_idr(req.amount_idr)).size(15).color(p.ink),
            ]
            .spacing(8)
            .align_y(Alignment::Center);

            if can_approve {
                top = top
                    .push(
                        button(text("Setujui").size(12))
                            .padding([5, 10])
                            .style(theme::olive_btn(p))
                            .on_press(Message::DecideReimburse(req.id.clone(), ApprovalStatus::Approved)),
                    )
                    .push(
                        button(text("Tolak").size(12))
                            .padding([5, 10])
                            .style(theme::danger_btn(p))
                            .on_press(Message::DecideReimburse(req.id.clone(), ApprovalStatus::Rejected)),
                    );
            }
            if can_pay {
                top = top.push(
                    button(text("Tandai Dibayar").size(12))
                        .padding([5, 10])
                        .style(theme::primary_btn(p))
                        .on_press(Message::DecideReimburse(req.id.clone(), ApprovalStatus::Paid)),
                );
            }

            let mut detail = format!(
                "Tanggal: {}  |  {}",
                req.expense_date.format("%Y-%m-%d"),
                req.description
            );
            if !req.receipt_url.is_empty() {
                detail.push_str(&format!("  |  Nota: {}", req.receipt_url));
            }
            if let Some(decider) = &req.decided_by {
                detail.push_str(&format!("  |  Diproses: {}", app.user_name(decider)));
            }

            list_col = list_col.push(
                container(column![top, text(detail).size(12).color(p.ink_muted)].spacing(4))
                    .width(Length::Fill)
                    .padding(12)
                    .style(theme::surface_style(p, 8.0)),
            );
        }
    }

    column![
        header,
        form,
        scrollable(list_col)
            .height(Length::Fill)
            .style(theme::studio_scrollable(p)),
    ]
        .spacing(12)
        .height(Length::Fill)
        .into()
}

fn stat_pill<'a>(p: Palette, label: &'a str, val: String) -> Element<'a, Message> {
    container(
        column![
            text(label).size(10).color(p.ink_muted),
            text(val).size(13).color(p.ink),
        ]
        .spacing(2),
    )
    .padding([6, 12])
    .style(theme::recessed_style(p, 8.0))
    .into()
}
