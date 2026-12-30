use iced::widget::{button, column, container, row, scrollable, text, Space};
use iced::{Alignment, Element, Length};

use crate::ui::app::{KanbanApp, Message};
use crate::ui::theme::{self, format_idr, Palette};

pub fn view<'a>(app: &'a KanbanApp, p: Palette) -> Element<'a, Message> {
    let header = container(
        row![
            column![
                text("Rekap HRD Bulanan").size(22).font(theme::FONT_BOLD).color(p.ink),
                text(format!(
                    "Periode {} {}  |  Seluruh angka dihitung langsung dari data absensi, cuti (batas 12 hari/tahun), dan reimburse.",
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
            button(text("Ekspor CSV").size(13))
                .padding([8, 16])
                .style(theme::primary_btn(p))
                .on_press(Message::ExportHrdCsv),
        ]
        .spacing(8)
        .align_y(Alignment::Center),
    )
    .width(Length::Fill)
    .padding([12, 16])
    .style(theme::surface_style(p, 10.0));

    let table_head = container(
        row![
            text("Nama").size(11).color(p.ink_muted).width(Length::Fixed(95.0)),
            text("Peran").size(11).color(p.ink_muted).width(Length::Fixed(95.0)),
            text("WFO").size(11).color(p.ink_muted).width(Length::Fixed(52.0)),
            text("WFH").size(11).color(p.ink_muted).width(Length::Fixed(52.0)),
            text("Klien").size(11).color(p.ink_muted).width(Length::Fixed(52.0)),
            text("Cuti/Thn").size(11).color(p.ink_muted).width(Length::Fixed(72.0)),
            text("Sisa Cuti").size(11).color(p.ink_muted).width(Length::Fixed(74.0)),
            text("Izin WFH").size(11).color(p.ink_muted).width(Length::Fixed(68.0)),
            text("Sakit").size(11).color(p.ink_muted).width(Length::Fixed(54.0)),
            text("Reimburse Disetujui").size(11).color(p.ink_muted).width(Length::Fill),
            text("Reimburse Dibayar").size(11).color(p.ink_muted).width(Length::Fill),
        ]
        .spacing(8),
    )
    .width(Length::Fill)
    .padding([10, 12])
    .style(theme::recessed_style(p, 8.0));

    let mut rows = column![table_head].spacing(5);

    for r in &app.hrd_recap {
        rows = rows.push(
            container(
                row![
                    text(&r.name).size(13).color(p.ink).width(Length::Fixed(95.0)),
                    text(r.role.label()).size(11).color(p.ink_muted).width(Length::Fixed(95.0)),
                    text(r.wfo_days.to_string()).size(12).color(p.ink).width(Length::Fixed(52.0)),
                    text(r.wfh_days.to_string()).size(12).color(p.ink).width(Length::Fixed(52.0)),
                    text(r.client_days.to_string()).size(12).color(p.ink).width(Length::Fixed(52.0)),
                    text(format!("{} hr", r.annual_leave_used))
                        .size(12)
                        .color(p.ink)
                        .width(Length::Fixed(72.0)),
                    text(format!("{} hr", r.annual_leave_remaining))
                        .size(12)
                        .color(if r.annual_leave_remaining <= 2 {
                            p.danger
                        } else {
                            p.olive
                        })
                        .width(Length::Fixed(74.0)),
                    text(format!("{} hr", r.approved_wfh_days))
                        .size(12)
                        .color(p.ink_muted)
                        .width(Length::Fixed(68.0)),
                    text(format!("{} hr", r.approved_sick_days))
                        .size(12)
                        .color(p.ink_muted)
                        .width(Length::Fixed(54.0)),
                    text(format_idr(r.reimburse_approved_idr))
                        .size(12)
                        .color(p.ink)
                        .width(Length::Fill),
                    text(format_idr(r.reimburse_paid_idr))
                        .size(12)
                        .color(p.olive)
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
        scrollable(rows)
            .height(Length::Fill)
            .style(theme::studio_scrollable(p)),
    ]
        .spacing(12)
        .height(Length::Fill)
        .into()
}
