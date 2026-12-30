use iced::font::{Family, Stretch, Style, Weight};
use iced::overlay::menu;
use iced::widget::{button, checkbox, container, pick_list, rule, scrollable, text_input};
use iced::{Background, Border, Color, Font, Shadow, Theme, Vector};

pub const FONT_SEMIBOLD: Font = Font {
    family: Family::SansSerif,
    weight: Weight::Semibold,
    stretch: Stretch::Normal,
    style: Style::Normal,
};

pub const FONT_BOLD: Font = Font {
    family: Family::SansSerif,
    weight: Weight::Bold,
    stretch: Stretch::Normal,
    style: Style::Normal,
};

pub const FONT_MONO: Font = Font::MONOSPACE;

pub fn indonesian_month_name(month: u32) -> &'static str {
    match month {
        1 => "Januari",
        2 => "Februari",
        3 => "Maret",
        4 => "April",
        5 => "Mei",
        6 => "Juni",
        7 => "Juli",
        8 => "Agustus",
        9 => "September",
        10 => "Oktober",
        11 => "November",
        12 => "Desember",
        _ => "Bulan",
    }
}

#[derive(Debug, Clone, Copy)]
pub struct Palette {
    pub canvas: Color,
    pub surface: Color,
    pub recessed: Color,
    pub border_subtle: Color,
    pub border_strong: Color,
    pub ink: Color,
    pub ink_muted: Color,
    pub terracotta: Color,
    pub terracotta_hover: Color,
    pub terracotta_ink: Color,
    pub olive: Color,
    pub olive_ink: Color,
    pub danger: Color,
    pub danger_bg: Color,
}

const fn rgb(r: u8, g: u8, b: u8) -> Color {
    Color::from_rgb(r as f32 / 255.0, g as f32 / 255.0, b as f32 / 255.0)
}

pub fn palette(dark: bool) -> Palette {
    if dark {
        Palette {
            canvas: rgb(0x14, 0x13, 0x12),
            surface: rgb(0x1E, 0x1C, 0x1A),
            recessed: rgb(0x26, 0x23, 0x20),
            border_subtle: rgb(0x3B, 0x36, 0x30),
            border_strong: rgb(0x6B, 0x63, 0x59),
            ink: rgb(0xF3, 0xEF, 0xE9),
            ink_muted: rgb(0xB4, 0xAC, 0xA0),
            terracotta: rgb(0xE0, 0x6D, 0x4C),
            terracotta_hover: rgb(0xEA, 0x82, 0x64),
            terracotta_ink: rgb(0x14, 0x13, 0x12),
            olive: rgb(0x4D, 0x7C, 0x64),
            olive_ink: rgb(0xFF, 0xFF, 0xFF),
            danger: rgb(0xF8, 0x71, 0x71),
            danger_bg: rgb(0x3A, 0x1D, 0x1D),
        }
    } else {
        Palette {
            canvas: rgb(0xF5, 0xF2, 0xEC),
            surface: rgb(0xFD, 0xFB, 0xF7),
            recessed: rgb(0xEA, 0xE5, 0xDC),
            border_subtle: rgb(0xD5, 0xCE, 0xC2),
            border_strong: rgb(0x8A, 0x82, 0x75),
            ink: rgb(0x18, 0x17, 0x15),
            ink_muted: rgb(0x57, 0x53, 0x4E),
            terracotta: rgb(0xB8, 0x4A, 0x2C),
            terracotta_hover: rgb(0x9C, 0x3B, 0x20),
            terracotta_ink: rgb(0xFF, 0xFF, 0xFF),
            olive: rgb(0x2C, 0x3E, 0x35),
            olive_ink: rgb(0xFF, 0xFF, 0xFF),
            danger: rgb(0xB4, 0x23, 0x18),
            danger_bg: rgb(0xFD, 0xEC, 0xEB),
        }
    }
}

pub fn iced_theme(dark: bool) -> Theme {
    let p = palette(dark);
    Theme::custom(
        if dark {
            "Tactile Studio Dark".to_string()
        } else {
            "Tactile Studio Light".to_string()
        },
        iced::theme::Palette {
            background: p.canvas,
            text: p.ink,
            primary: p.terracotta,
            success: p.olive,
            danger: p.danger,
        },
    )
}

pub type ContainerStyleFn = Box<dyn Fn(&Theme) -> container::Style>;
pub type ButtonStyleFn = Box<dyn Fn(&Theme, button::Status) -> button::Style>;

pub fn canvas_style(p: Palette) -> ContainerStyleFn {
    Box::new(move |_| container::Style {
        background: Some(Background::Color(p.canvas)),
        text_color: Some(p.ink),
        ..Default::default()
    })
}

pub fn surface_style(p: Palette, radius: f32) -> ContainerStyleFn {
    Box::new(move |_| container::Style {
        background: Some(Background::Color(p.surface)),
        text_color: Some(p.ink),
        border: Border {
            color: p.border_subtle,
            width: 1.0,
            radius: radius.into(),
        },
        ..Default::default()
    })
}

pub fn recessed_style(p: Palette, radius: f32) -> ContainerStyleFn {
    Box::new(move |_| container::Style {
        background: Some(Background::Color(p.recessed)),
        text_color: Some(p.ink),
        border: Border {
            color: p.border_subtle,
            width: 1.0,
            radius: radius.into(),
        },
        ..Default::default()
    })
}

pub fn warning_box_style(p: Palette) -> ContainerStyleFn {
    Box::new(move |_| container::Style {
        background: Some(Background::Color(p.danger_bg)),
        text_color: Some(p.danger),
        border: Border {
            color: p.danger,
            width: 1.0,
            radius: 8.0.into(),
        },
        ..Default::default()
    })
}

pub fn badge_style(bg: Color, fg: Color, border_color: Color) -> ContainerStyleFn {
    Box::new(move |_| container::Style {
        background: Some(Background::Color(bg)),
        text_color: Some(fg),
        border: Border {
            color: border_color,
            width: 1.0,
            radius: 6.0.into(),
        },
        ..Default::default()
    })
}

pub fn modal_card_style(p: Palette) -> ContainerStyleFn {
    Box::new(move |_| container::Style {
        background: Some(Background::Color(p.surface)),
        text_color: Some(p.ink),
        border: Border {
            color: p.border_strong,
            width: 1.0,
            radius: 12.0.into(),
        },
        shadow: Shadow {
            color: Color::from_rgba(0.0, 0.0, 0.0, 0.22),
            offset: Vector::new(0.0, 8.0),
            blur_radius: 24.0,
        },
    })
}

pub fn calendar_cell_style(
    p: Palette,
    in_month: bool,
    is_today: bool,
    is_holiday: bool,
) -> ContainerStyleFn {
    Box::new(move |_| {
        let bg = if !in_month {
            p.recessed
        } else if is_holiday {
            Color { a: 0.45, ..p.danger_bg }
        } else {
            p.surface
        };
        let border_col = if is_today {
            p.terracotta
        } else if is_holiday && in_month {
            Color { a: 0.45, ..p.danger }
        } else {
            p.border_subtle
        };
        container::Style {
            background: Some(Background::Color(bg)),
            text_color: Some(if in_month { p.ink } else { p.ink_muted }),
            border: Border {
                color: border_col,
                width: if is_today { 2.0 } else { 1.0 },
                radius: 8.0.into(),
            },
            ..Default::default()
        }
    })
}

pub fn drop_target_column_style(p: Palette) -> ContainerStyleFn {
    Box::new(move |_| container::Style {
        background: Some(Background::Color(p.surface)),
        text_color: Some(p.ink),
        border: Border {
            color: p.terracotta,
            width: 2.0,
            radius: 10.0.into(),
        },
        ..Default::default()
    })
}

pub fn drag_placeholder_style(p: Palette) -> ContainerStyleFn {
    Box::new(move |_| container::Style {
        background: Some(Background::Color(p.canvas)),
        text_color: Some(p.ink_muted),
        border: Border {
            color: p.border_strong,
            width: 1.0,
            radius: 8.0.into(),
        },
        ..Default::default()
    })
}

pub fn drag_ghost_style(p: Palette) -> ContainerStyleFn {
    Box::new(move |_| container::Style {
        background: Some(Background::Color(p.surface)),
        text_color: Some(p.ink),
        border: Border {
            color: p.terracotta,
            width: 2.0,
            radius: 8.0.into(),
        },
        shadow: Shadow {
            color: Color::from_rgba(0.0, 0.0, 0.0, 0.30),
            offset: Vector::new(0.0, 10.0),
            blur_radius: 22.0,
        },
    })
}

pub fn drop_line_style(p: Palette) -> ContainerStyleFn {
    Box::new(move |_| container::Style {
        background: Some(Background::Color(p.terracotta)),
        border: Border {
            color: p.terracotta,
            width: 0.0,
            radius: 2.0.into(),
        },
        ..Default::default()
    })
}

pub fn primary_btn(p: Palette) -> ButtonStyleFn {
    Box::new(move |_, status| {
        let bg = match status {
            button::Status::Hovered | button::Status::Pressed => p.terracotta_hover,
            button::Status::Disabled => p.border_subtle,
            button::Status::Active => p.terracotta,
        };
        let fg = match status {
            button::Status::Disabled => p.ink_muted,
            _ => p.terracotta_ink,
        };
        button::Style {
            background: Some(Background::Color(bg)),
            text_color: fg,
            border: Border {
                color: bg,
                width: 1.0,
                radius: 8.0.into(),
            },
            ..Default::default()
        }
    })
}

pub fn ink_btn(p: Palette) -> ButtonStyleFn {
    Box::new(move |_, status| {
        let bg = match status {
            button::Status::Hovered | button::Status::Pressed => p.border_strong,
            button::Status::Disabled => p.border_subtle,
            button::Status::Active => p.ink,
        };
        button::Style {
            background: Some(Background::Color(bg)),
            text_color: p.canvas,
            border: Border {
                color: bg,
                width: 1.0,
                radius: 8.0.into(),
            },
            ..Default::default()
        }
    })
}

pub fn olive_btn(p: Palette) -> ButtonStyleFn {
    Box::new(move |_, status| {
        let bg = match status {
            button::Status::Disabled => p.border_subtle,
            button::Status::Hovered | button::Status::Pressed => Color { a: 0.88, ..p.olive },
            button::Status::Active => p.olive,
        };
        button::Style {
            background: Some(Background::Color(bg)),
            text_color: p.olive_ink,
            border: Border {
                color: bg,
                width: 1.0,
                radius: 8.0.into(),
            },
            ..Default::default()
        }
    })
}

pub fn outline_btn(p: Palette) -> ButtonStyleFn {
    Box::new(move |_, status| {
        let bg = match status {
            button::Status::Hovered | button::Status::Pressed => p.recessed,
            _ => p.surface,
        };
        let border_col = match status {
            button::Status::Hovered | button::Status::Pressed => p.border_strong,
            _ => p.border_subtle,
        };
        button::Style {
            background: Some(Background::Color(bg)),
            text_color: p.ink,
            border: Border {
                color: border_col,
                width: 1.0,
                radius: 8.0.into(),
            },
            ..Default::default()
        }
    })
}

pub fn danger_btn(p: Palette) -> ButtonStyleFn {
    Box::new(move |_, status| {
        let bg = match status {
            button::Status::Hovered | button::Status::Pressed => p.danger,
            _ => p.danger_bg,
        };
        let fg = match status {
            button::Status::Hovered | button::Status::Pressed => Color::WHITE,
            _ => p.danger,
        };
        button::Style {
            background: Some(Background::Color(bg)),
            text_color: fg,
            border: Border {
                color: p.danger,
                width: 1.0,
                radius: 8.0.into(),
            },
            ..Default::default()
        }
    })
}

pub fn nav_btn(p: Palette, active: bool) -> ButtonStyleFn {
    Box::new(move |_, status| {
        let bg = if active {
            p.recessed
        } else {
            match status {
                button::Status::Hovered | button::Status::Pressed => p.recessed,
                _ => Color::TRANSPARENT,
            }
        };
        button::Style {
            background: Some(Background::Color(bg)),
            text_color: if active { p.ink } else { p.ink_muted },
            border: Border {
                color: if active { p.terracotta } else { Color::TRANSPARENT },
                width: if active { 1.5 } else { 0.0 },
                radius: 8.0.into(),
            },
            ..Default::default()
        }
    })
}

pub fn studio_input(p: Palette) -> impl Fn(&Theme, text_input::Status) -> text_input::Style {
    move |_, status| {
        let border_col = match status {
            text_input::Status::Focused => p.terracotta,
            text_input::Status::Hovered => p.border_strong,
            _ => p.border_subtle,
        };
        text_input::Style {
            background: Background::Color(p.surface),
            border: Border {
                color: border_col,
                width: 1.0,
                radius: 8.0.into(),
            },
            icon: p.ink_muted,
            placeholder: p.ink_muted,
            value: p.ink,
            selection: Color { a: 0.25, ..p.terracotta },
        }
    }
}

pub fn studio_pick_list(p: Palette) -> impl Fn(&Theme, pick_list::Status) -> pick_list::Style {
    move |_, status| {
        let (bg, border_col) = match status {
            pick_list::Status::Opened => (p.recessed, p.terracotta),
            pick_list::Status::Hovered => (p.recessed, p.border_strong),
            pick_list::Status::Active => (p.surface, p.border_subtle),
        };
        pick_list::Style {
            text_color: p.ink,
            placeholder_color: p.ink_muted,
            handle_color: p.ink_muted,
            background: Background::Color(bg),
            border: Border {
                color: border_col,
                width: 1.0,
                radius: 8.0.into(),
            },
        }
    }
}

/// Styling popup menu untuk semua dropdown (`pick_list`) agar selaras Tactile Studio di mode terang & gelap.
pub fn studio_menu(p: Palette) -> impl Fn(&Theme) -> menu::Style {
    move |_| menu::Style {
        background: Background::Color(p.surface),
        border: Border {
            color: p.border_strong,
            width: 1.0,
            radius: 8.0.into(),
        },
        text_color: p.ink,
        selected_text_color: p.terracotta_ink,
        selected_background: Background::Color(p.terracotta),
    }
}

/// Styling scrollbar agar tipis, tenang, dan konsisten di mode terang & gelap.
pub fn studio_scrollable(p: Palette) -> impl Fn(&Theme, scrollable::Status) -> scrollable::Style {
    move |_, status| {
        let scroller_color = match status {
            scrollable::Status::Dragged { .. } => p.terracotta,
            scrollable::Status::Hovered { .. } => p.border_strong,
            scrollable::Status::Active => p.border_subtle,
        };
        let rail = scrollable::Rail {
            background: Some(Background::Color(Color::TRANSPARENT)),
            border: Border {
                color: Color::TRANSPARENT,
                width: 0.0,
                radius: 4.0.into(),
            },
            scroller: scrollable::Scroller {
                color: scroller_color,
                border: Border {
                    color: Color::TRANSPARENT,
                    width: 0.0,
                    radius: 4.0.into(),
                },
            },
        };
        scrollable::Style {
            container: container::Style::default(),
            vertical_rail: rail,
            horizontal_rail: rail,
            gap: None,
        }
    }
}

/// Styling checkbox agar warna centang memakai olive dan border tegas.
pub fn studio_checkbox(p: Palette) -> impl Fn(&Theme, checkbox::Status) -> checkbox::Style {
    move |_, status| {
        let is_checked = matches!(
            status,
            checkbox::Status::Active { is_checked: true }
                | checkbox::Status::Hovered { is_checked: true }
                | checkbox::Status::Disabled { is_checked: true }
        );
        let is_hovered = matches!(status, checkbox::Status::Hovered { .. });

        checkbox::Style {
            background: Background::Color(if is_checked { p.olive } else { p.surface }),
            icon_color: p.olive_ink,
            border: Border {
                color: if is_checked {
                    p.olive
                } else if is_hovered {
                    p.terracotta
                } else {
                    p.border_strong
                },
                width: 1.5,
                radius: 5.0.into(),
            },
            text_color: Some(if is_checked { p.ink_muted } else { p.ink }),
        }
    }
}

/// Garis pemisah tipis 1px.
pub fn studio_rule(p: Palette) -> impl Fn(&Theme) -> rule::Style {
    move |_| rule::Style {
        color: p.border_subtle,
        width: 1,
        radius: 0.0.into(),
        fill_mode: rule::FillMode::Full,
    }
}

pub fn format_idr(amount: i64) -> String {
    let neg = amount < 0;
    let digits = amount.unsigned_abs().to_string();
    let mut out = String::new();
    for (i, ch) in digits.chars().rev().enumerate() {
        if i > 0 && i % 3 == 0 {
            out.push('.');
        }
        out.push(ch);
    }
    let formatted: String = out.chars().rev().collect();
    if neg {
        format!("-Rp {formatted}")
    } else {
        format!("Rp {formatted}")
    }
}
