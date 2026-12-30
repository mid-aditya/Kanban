use chrono::Local;
use iced::widget::{button, column, container, pick_list, row, scrollable, text, text_input, Space};
use iced::{Alignment, Element, Length};

use crate::domain::holidays::holiday_name;
use crate::domain::models::WorkMode;
use crate::ui::app::{KanbanApp, Message};
use crate::ui::theme::{self, Palette};

pub fn view<'a>(app: &'a KanbanApp, p: Palette) -> Element<'a, Message> {
    let today = Local::now().date_naive();
    let user = app.current_user();

    let my_today = app
        .attendance
        .iter()
        .find(|a| a.user_id == user.id && a.date == today);

    let today_records: Vec<_> = app.attendance.iter().filter(|a| a.date == today).collect();
    let holiday_today = holiday_name(today);

    let period_label = format!(
        "{} {}",
        theme::indonesian_month_name(app.period_month),
        app.period_year
    );

    // Header
    let header = container(
        row![
            column![
                text("Absensi Harian Tim").size(22).font(theme::FONT_BOLD).color(p.ink),
                text(format!(
                    "Hari ini: {}  |  Periode rekap: {}",
                    today.format("%d %b %Y"),
                    period_label
                ))
                .size(12)
                .color(p.ink_muted),
            ]
            .spacing(2),
            Space::with_width(Length::Fill),
            button(text("< Bulan").size(12))
                .padding([7, 10])
                .style(theme::outline_btn(p))
                .on_press(Message::PrevPeriodMonth),
            button(text("Bulan >").size(12))
                .padding([7, 10])
                .style(theme::outline_btn(p))
                .on_press(Message::NextPeriodMonth),
        ]
        .spacing(8)
        .align_y(Alignment::Center),
    )
    .width(Length::Fill)
    .padding([12, 16])
    .style(theme::surface_style(p, 10.0));

    // Check-in / Check-out panel
    let action_panel: Element<'_, Message> = if let Some(rec) = my_today {
        let mut r = row![
            column![
                text(format!("Kamu sudah absen masuk hari ini ({})", rec.work_mode.label()))
                    .size(14)
                    .color(p.ink),
                text(format!(
                    "Masuk: {}  |  Pulang: {}  |  Catatan: {}",
                    rec.check_in,
                    rec.check_out.as_deref().unwrap_or("Belum check-out"),
                    if rec.note.is_empty() { "-" } else { &rec.note }
                ))
                .size(12)
                .color(p.ink_muted),
            ]
            .spacing(3),
            Space::with_width(Length::Fill),
        ]
        .spacing(10)
        .align_y(Alignment::Center);

        if rec.check_out.is_none() {
            r = r.push(
                button(text("Absen Pulang (Check-out)").size(13))
                    .padding([9, 16])
                    .style(theme::primary_btn(p))
                    .on_press(Message::SubmitCheckOut),
            );
        } else {
            r = r.push(
                container(text("Absensi Hari Ini Selesai").size(12).color(p.olive_ink))
                    .padding([6, 12])
                    .style(theme::badge_style(p.olive, p.olive_ink, p.olive)),
            );
        }

        container(r)
            .width(Length::Fill)
            .padding(14)
            .style(theme::surface_style(p, 10.0))
            .into()
    } else {
        let mut col = column![
            text(format!("Catat Kehadiran ({})", user.name)).size(15).color(p.ink),
        ]
        .spacing(8);

        if let Some(h) = holiday_today {
            col = col.push(
                text(format!("Catatan kalender: hari ini adalah tanggal merah ({h})."))
                    .size(12)
                    .color(p.danger),
            );
        }

        col = col.push(
            row![
                pick_list(
                    WorkMode::ALL.as_slice(),
                    Some(app.att_mode),
                    Message::AttendanceModeChanged,
                )
                .padding([8, 12])
                .text_size(13)
                .style(theme::studio_pick_list(p))
                .menu_style(theme::studio_menu(p)),
                text_input("Rencana kerja hari ini (opsional)...", &app.att_note)
                    .on_input(Message::AttendanceNoteChanged)
                    .on_submit(Message::SubmitCheckIn)
                    .padding([8, 12])
                    .width(Length::Fill)
                    .style(theme::studio_input(p)),
                button(text("Absen Masuk (Check-in)").size(13))
                    .padding([9, 16])
                    .style(theme::primary_btn(p))
                    .on_press(Message::SubmitCheckIn),
            ]
            .spacing(8)
            .align_y(Alignment::Center),
        );

        container(col)
            .width(Length::Fill)
            .padding(14)
            .style(theme::surface_style(p, 10.0))
            .into()
    };

    // Today's team snapshot (all 16 employees)
    let mut team_col = column![
        text(format!(
            "Kehadiran Tim Hari Ini ({}/{} hadir)",
            today_records.len(),
            app.users.len()
        ))
        .size(14)
        .color(p.ink),
    ]
    .spacing(6);

    for u in &app.users {
        let rec = today_records.iter().find(|r| r.user_id == u.id);
        let status_badge: Element<'_, Message> = if let Some(r) = rec {
            container(
                text(format!(
                    "{} ({} - {})",
                    r.work_mode.label(),
                    r.check_in,
                    r.check_out.as_deref().unwrap_or("aktif")
                ))
                .size(11)
                .color(p.olive_ink),
            )
            .padding([3, 8])
            .style(theme::badge_style(p.olive, p.olive_ink, p.olive))
            .into()
        } else {
            container(text("Belum absen").size(11).color(p.ink_muted))
                .padding([3, 8])
                .style(theme::badge_style(p.recessed, p.ink_muted, p.border_subtle))
                .into()
        };

        team_col = team_col.push(
            container(
                row![
                    text(&u.name).size(13).color(p.ink).width(Length::Fixed(110.0)),
                    text(u.role.label()).size(11).color(p.ink_muted).width(Length::Fixed(105.0)),
                    status_badge,
                    Space::with_width(Length::Fill),
                    text(rec.map(|r| r.note.as_str()).unwrap_or(""))
                        .size(12)
                        .color(p.ink_muted),
                ]
                .spacing(10)
                .align_y(Alignment::Center),
            )
            .width(Length::Fill)
            .padding([8, 12])
            .style(theme::surface_style(p, 8.0)),
        );
    }

    // Monthly log
    let mut log_col = column![
        text(format!(
            "Riwayat Absensi Bulan {:02}/{} ({} catatan)",
            app.period_month,
            app.period_year,
            app.attendance.len()
        ))
        .size(14)
        .color(p.ink),
    ]
    .spacing(6);

    if app.attendance.is_empty() {
        log_col = log_col.push(
            container(text("Belum ada catatan absensi pada bulan ini.").size(13).color(p.ink_muted))
                .width(Length::Fill)
                .padding(16)
                .style(theme::surface_style(p, 8.0)),
        );
    } else {
        for rec in &app.attendance {
            log_col = log_col.push(
                container(
                    row![
                        text(rec.date.format("%Y-%m-%d").to_string())
                            .size(12)
                            .color(p.ink_muted)
                            .width(Length::Fixed(95.0)),
                        text(app.user_name(&rec.user_id))
                            .size(13)
                            .color(p.ink)
                            .width(Length::Fixed(100.0)),
                        text(rec.work_mode.label())
                            .size(12)
                            .color(p.ink)
                            .width(Length::Fixed(115.0)),
                        text(format!(
                            "{} s/d {}",
                            rec.check_in,
                            rec.check_out.as_deref().unwrap_or("-")
                        ))
                        .size(12)
                        .color(p.ink_muted)
                        .width(Length::Fixed(110.0)),
                        text(&rec.note).size(12).color(p.ink_muted).width(Length::Fill),
                    ]
                    .spacing(8)
                    .align_y(Alignment::Center),
                )
                .width(Length::Fill)
                .padding([7, 12])
                .style(theme::surface_style(p, 8.0)),
            );
        }
    }

    column![
        header,
        action_panel,
        scrollable(
            row![
                column![team_col].width(Length::FillPortion(1)),
                column![log_col].width(Length::FillPortion(1)),
            ]
            .spacing(14),
        )
        .height(Length::Fill)
        .style(theme::studio_scrollable(p)),
    ]
    .spacing(12)
    .height(Length::Fill)
    .into()
}
