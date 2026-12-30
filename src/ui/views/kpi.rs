use iced::widget::{button, column, container, row, scrollable, text, Space};
use iced::{Alignment, Element, Length};

use crate::domain::rbac;
use crate::ui::app::{KanbanApp, Message};
use crate::ui::theme::{self, Palette};

pub fn view<'a>(app: &'a KanbanApp, p: Palette) -> Element<'a, Message> {
    let user = app.current_user();
    let company_wide = rbac::can_view_company_kpi(user.role);

    let header = container(
        row![
            column![
                text("Dashboard KPI Tim & Project").size(22).font(theme::FONT_BOLD).color(p.ink),
                text(format!(
                    "Periode {} {}  |  Metrik dihitung langsung dari progres kartu tugas, ketepatan tenggat, batas WIP, dan kehadiran.",
                    theme::indonesian_month_name(app.period_month),
                    app.period_year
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

    // Project KPI cards (filtered for programmer's projects or all for executives/HRD/PM)
    let visible_proj_ids: Vec<&str> = app
        .visible_projects()
        .into_iter()
        .map(|pr| pr.id.as_str())
        .collect();

    let mut proj_section = column![
        text("KPI Per Project").size(15).color(p.ink),
    ]
    .spacing(8);

    let mut proj_row = row![].spacing(10);
    for pk in &app.project_kpis {
        if !company_wide && !visible_proj_ids.contains(&pk.project_id.as_str()) {
            continue;
        }
        let pct = if pk.total_cards == 0 {
            0
        } else {
            (pk.completed_cards * 100) / pk.total_cards
        };

        proj_row = proj_row.push(
            container(
                column![
                    text(&pk.project_name).size(15).color(p.ink),
                    text(format!("PIC: {}", pk.pic_name)).size(12).color(p.ink_muted),
                    Space::with_height(6),
                    row![
                        kpi_metric(p, "Selesai", format!("{}/{} ({pct}%)", pk.completed_cards, pk.total_cards), false),
                        kpi_metric(p, "Terlambat", format!("{}", pk.overdue_cards), pk.overdue_cards > 0),
                        kpi_metric(p, "Over WIP", format!("{}", pk.over_wip_lists), pk.over_wip_lists > 0),
                    ]
                    .spacing(8),
                ]
                .spacing(4),
            )
            .width(Length::Fill)
            .padding(14)
            .style(theme::surface_style(p, 10.0)),
        );
    }
    proj_section = proj_section.push(proj_row);

    // Member KPI table
    let mut mem_col = column![
        text(if company_wide {
            "KPI Per Anggota (Seluruh Tim)"
        } else {
            "KPI Pribadi"
        })
        .size(15)
        .color(p.ink),
        container(
            row![
                text("Anggota").size(11).color(p.ink_muted).width(Length::Fixed(105.0)),
                text("Peran").size(11).color(p.ink_muted).width(Length::Fixed(100.0)),
                text("Tugas").size(11).color(p.ink_muted).width(Length::Fixed(70.0)),
                text("Selesai").size(11).color(p.ink_muted).width(Length::Fixed(75.0)),
                text("Tepat Waktu").size(11).color(p.ink_muted).width(Length::Fixed(95.0)),
                text("Terlambat").size(11).color(p.ink_muted).width(Length::Fixed(80.0)),
                text("Hadir/Bln").size(11).color(p.ink_muted).width(Length::Fixed(80.0)),
                text("Sisa Cuti").size(11).color(p.ink_muted).width(Length::Fill),
            ]
            .spacing(8),
        )
        .width(Length::Fill)
        .padding([9, 12])
        .style(theme::recessed_style(p, 8.0)),
    ]
    .spacing(6);

    for mk in &app.member_kpis {
        if !company_wide && mk.user_id != user.id {
            continue;
        }
        let on_time_str = if mk.completed_cards == 0 {
            "0%".to_string()
        } else {
            format!("{}%", (mk.on_time_completed * 100) / mk.completed_cards)
        };

        mem_col = mem_col.push(
            container(
                row![
                    text(&mk.name).size(13).color(p.ink).width(Length::Fixed(105.0)),
                    text(mk.role.label()).size(11).color(p.ink_muted).width(Length::Fixed(100.0)),
                    text(mk.assigned_cards.to_string()).size(12).color(p.ink).width(Length::Fixed(70.0)),
                    text(mk.completed_cards.to_string()).size(12).color(p.olive).width(Length::Fixed(75.0)),
                    text(on_time_str).size(12).color(p.ink).width(Length::Fixed(95.0)),
                    text(mk.overdue_cards.to_string())
                        .size(12)
                        .color(if mk.overdue_cards > 0 { p.danger } else { p.ink_muted })
                        .width(Length::Fixed(80.0)),
                    text(format!("{} hr", mk.attendance_days_month))
                        .size(12)
                        .color(p.ink)
                        .width(Length::Fixed(80.0)),
                    text(format!("{} / 12 hr", mk.annual_leave_remaining))
                        .size(12)
                        .color(if mk.annual_leave_remaining <= 2 {
                            p.danger
                        } else {
                            p.ink_muted
                        })
                        .width(Length::Fill),
                ]
                .spacing(8)
                .align_y(Alignment::Center),
            )
            .width(Length::Fill)
            .padding([8, 12])
            .style(theme::surface_style(p, 8.0)),
        );
    }

    column![
        header,
        scrollable(column![proj_section, mem_col].spacing(18))
            .height(Length::Fill)
            .style(theme::studio_scrollable(p)),
    ]
    .spacing(12)
    .height(Length::Fill)
    .into()
}

fn kpi_metric<'a>(
    p: Palette,
    label: &'a str,
    value: String,
    alert: bool,
) -> Element<'a, Message> {
    container(
        column![
            text(label).size(10).color(p.ink_muted),
            text(value)
                .size(13)
                .color(if alert { p.danger } else { p.ink }),
        ]
        .spacing(2),
    )
    .padding([6, 10])
    .width(Length::Fill)
    .style(if alert {
        theme::warning_box_style(p)
    } else {
        theme::recessed_style(p, 8.0)
    })
    .into()
}
