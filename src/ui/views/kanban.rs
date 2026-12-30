use chrono::{Datelike, Local, NaiveDate};
use iced::widget::{
    button, checkbox, column, container, mouse_area, pick_list, row, rule, scrollable, text,
    text_input, Space,
};
use iced::{mouse, Alignment, Element, Length};

use crate::domain::holidays::{holiday_name, indonesian_holidays};
use crate::domain::models::*;
use crate::domain::rbac;
use crate::ui::app::{BoardMode, KanbanApp, Message, UserOption};
use crate::ui::theme::{self, Palette};

pub fn view<'a>(app: &'a KanbanApp, p: Palette) -> Element<'a, Message> {
    let user = app.current_user();
    let Some(project) = app.active_project() else {
        return container(
            column![
                text("Belum ada project yang dapat diakses").size(20).color(p.ink),
                text("Minta Bos, Manajemen, atau PM menambahkan kamu ke sebuah project.").size(13).color(p.ink_muted),
            ]
            .spacing(8),
        )
        .padding(24)
        .width(Length::Fill)
        .style(theme::surface_style(p, 10.0))
        .into();
    };

    let pic_name = app.user_name(&project.pic_user_id);
    let can_manage = rbac::can_manage_lists(user, project);
    let can_edit = rbac::can_edit_tasks(user, project);

    // Header Bar
    let mut header = row![
        column![
            text(&project.name).size(22).font(theme::FONT_BOLD).color(p.ink),
            text(format!(
                "PIC: {}  |  {} anggota  |  {}",
                pic_name,
                project.member_ids.len(),
                project.description
            ))
            .size(12)
            .color(p.ink_muted),
        ]
        .spacing(2),
        Space::with_width(Length::Fill),
        mode_tab(p, "Kanban", app.board_mode == BoardMode::Kanban, BoardMode::Kanban),
        mode_tab(p, "Tabel", app.board_mode == BoardMode::Table, BoardMode::Table),
        mode_tab(p, "Kalender", app.board_mode == BoardMode::Calendar, BoardMode::Calendar),
    ]
    .spacing(8)
    .align_y(Alignment::Center);

    if rbac::can_create_project(user.role) {
        header = header.push(
            button(text(if app.show_new_project_form { "Tutup Form" } else { "+ Project Baru" }).size(12))
                .padding([8, 12])
                .style(theme::primary_btn(p))
                .on_press(Message::ToggleNewProjectForm),
        );
    }

    let mut root = column![
        container(header)
            .width(Length::Fill)
            .padding([12, 16])
            .style(theme::surface_style(p, 10.0)),
    ]
    .spacing(12)
    .height(Length::Fill);

    // Optional Create Project form (PIC can be Boss, Management, or PM)
    if app.show_new_project_form {
        let pic_candidates: Vec<UserOption> = app
            .users
            .iter()
            .filter(|u| rbac::can_be_project_pic(u.role))
            .map(|u| UserOption {
                id: u.id.clone(),
                label: format!("{} ({})", u.name, u.role.label()),
            })
            .collect();
        let selected_pic = pic_candidates
            .iter()
            .find(|o| o.id == app.new_project_pic_id)
            .cloned();

        root = root.push(
            container(
                column![
                    text("Buat Workspace Project Baru").size(14).color(p.ink),
                    row![
                        text_input("Nama project...", &app.new_project_name)
                            .on_input(Message::NewProjectNameChanged)
                            .padding(8)
                            .width(Length::FillPortion(2))
                            .style(theme::studio_input(p)),
                        text_input("Deskripsi singkat...", &app.new_project_desc)
                            .on_input(Message::NewProjectDescChanged)
                            .padding(8)
                            .width(Length::FillPortion(3))
                            .style(theme::studio_input(p)),
                        pick_list(pic_candidates, selected_pic, Message::NewProjectPicChanged)
                            .placeholder("Pilih PIC (Bos/Manajemen/PM)")
                            .padding(8)
                            .text_size(13)
                            .style(theme::studio_pick_list(p))
                            .menu_style(theme::studio_menu(p)),
                        button(text("Simpan Project").size(13))
                            .padding([8, 14])
                            .style(theme::primary_btn(p))
                            .on_press(Message::SubmitNewProject),
                    ]
                    .spacing(8)
                    .align_y(Alignment::Center),
                ]
                .spacing(8),
            )
            .width(Length::Fill)
            .padding(14)
            .style(theme::surface_style(p, 10.0)),
        );
    }

    // Filter & Quick-Add Bar
    let mut filter_row = row![
        text_input("Cari kartu berdasarkan judul, label, atau deskripsi...", &app.board_search)
            .on_input(Message::BoardSearchChanged)
            .padding([7, 10])
            .width(Length::Fixed(290.0))
            .style(theme::studio_input(p)),
        prio_chip(p, "Semua", app.priority_filter.is_none(), None),
        prio_chip(p, "Mendesak", app.priority_filter == Some(Priority::Urgent), Some(Priority::Urgent)),
        prio_chip(p, "Tinggi", app.priority_filter == Some(Priority::High), Some(Priority::High)),
        prio_chip(p, "Sedang", app.priority_filter == Some(Priority::Medium), Some(Priority::Medium)),
        prio_chip(p, "Rendah", app.priority_filter == Some(Priority::Low), Some(Priority::Low)),
    ]
    .spacing(6)
    .align_y(Alignment::Center);

    if can_manage {
        filter_row = filter_row
            .push(Space::with_width(Length::Fill))
            .push(
                text_input("Daftar baru...", &app.new_list_title)
                    .on_input(Message::NewListTitleChanged)
                    .padding([7, 10])
                    .width(Length::Fixed(140.0))
                    .style(theme::studio_input(p)),
            )
            .push(
                text_input("WIP", &app.new_list_wip)
                    .on_input(Message::NewListWipChanged)
                    .padding([7, 8])
                    .width(Length::Fixed(56.0))
                    .style(theme::studio_input(p)),
            )
            .push(
                button(text("+ Daftar").size(12))
                    .padding([7, 12])
                    .style(theme::ink_btn(p))
                    .on_press(Message::SubmitNewList),
            );
    }

    root = root.push(filter_row);

    // Quick add card bar (when editable)
    if can_edit && !app.lists.is_empty() {
        let list_names: Vec<String> = app.lists.iter().map(|l| l.title.clone()).collect();
        let active_list_name = app
            .lists
            .iter()
            .find(|l| l.id == app.quick_card_list_id)
            .map(|l| l.title.clone());

        let lists_for_lookup = app.lists.clone();
        let quick_bar = container(
            row![
                text("Tambah kartu cepat:").size(12).color(p.ink_muted),
                text_input("Judul tugas baru...", &app.quick_card_title)
                    .on_input(Message::NewCardTitleChanged)
                    .on_submit(Message::SubmitQuickCard)
                    .padding([7, 10])
                    .width(Length::Fill)
                    .style(theme::studio_input(p)),
                pick_list(list_names, active_list_name, move |chosen| {
                    let lid = lists_for_lookup
                        .iter()
                        .find(|l| l.title == chosen)
                        .map(|l| l.id.clone())
                        .unwrap_or_default();
                    Message::NewCardListChanged(lid)
                })
                .padding([7, 10])
                .text_size(12)
                .style(theme::studio_pick_list(p))
                .menu_style(theme::studio_menu(p)),
                pick_list(
                    Priority::ALL.as_slice(),
                    Some(app.quick_card_priority),
                    Message::NewCardPriorityChanged,
                )
                .padding([7, 10])
                .text_size(12)
                .style(theme::studio_pick_list(p))
                .menu_style(theme::studio_menu(p)),
                button(text("+ Tambah Kartu").size(12))
                    .padding([7, 14])
                    .style(theme::primary_btn(p))
                    .on_press(Message::SubmitQuickCard),
            ]
            .spacing(8)
            .align_y(Alignment::Center),
        )
        .width(Length::Fill)
        .padding([8, 12])
        .style(theme::surface_style(p, 8.0));

        root = root.push(quick_bar);
    }

    // Filtered cards
    let kw = app.board_search.trim().to_lowercase();
    let filtered_cards: Vec<&TaskCard> = app
        .cards
        .iter()
        .filter(|c| {
            let match_kw = kw.is_empty()
                || c.title.to_lowercase().contains(&kw)
                || c.description.to_lowercase().contains(&kw)
                || c.label.to_lowercase().contains(&kw);
            let match_prio = app
                .priority_filter
                .map(|pf| c.priority == pf)
                .unwrap_or(true);
            match_kw && match_prio
        })
        .collect();

    // Main Board Mode content
    let board_area: Element<'_, Message> = match app.board_mode {
        BoardMode::Kanban => view_kanban_columns(app, p, &filtered_cards, can_manage, can_edit),
        BoardMode::Table => view_table(app, p, &filtered_cards, can_edit),
        BoardMode::Calendar => view_calendar(app, p, &filtered_cards),
    };

    // If a card is selected, show side detail drawer cleanly alongside the board!
    if let Some(sel_id) = &app.selected_card_id {
        if let Some(card) = app.cards.iter().find(|c| &c.id == sel_id) {
            let detail = view_card_detail(app, p, card, can_manage, can_edit);
            root = root.push(
                row![
                    container(board_area).width(Length::Fill).height(Length::Fill),
                    detail,
                ]
                .spacing(12)
                .height(Length::Fill),
            );
            return root.into();
        }
    }

    root = root.push(container(board_area).width(Length::Fill).height(Length::Fill));
    root.into()
}

fn view_kanban_columns<'a>(
    app: &'a KanbanApp,
    p: Palette,
    filtered_cards: &[&'a TaskCard],
    can_manage: bool,
    can_edit: bool,
) -> Element<'a, Message> {
    let today = Local::now().date_naive();
    let mut cols = row![].spacing(12).align_y(Alignment::Start);

    for (idx, list) in app.lists.iter().enumerate() {
        let list_cards: Vec<&TaskCard> = filtered_cards
            .iter()
            .copied()
            .filter(|c| c.list_id == list.id)
            .collect();
        let total_in_list = app.cards.iter().filter(|c| c.list_id == list.id).count() as i32;
        let over_wip = list.wip_limit.map(|lim| total_in_list > lim).unwrap_or(false);
        let is_dragging_any = app.dragging_card_id.is_some();
        let is_drop_target =
            is_dragging_any && app.drag_hover_list_id.as_deref() == Some(list.id.as_str());

        let wip_text = match list.wip_limit {
            Some(lim) => format!("{total_in_list}/{lim}"),
            None => format!("{total_in_list}"),
        };

        let mut col_header = row![
            text(&list.title).size(14).font(theme::FONT_SEMIBOLD).color(p.ink),
            Space::with_width(Length::Fill),
            container(text(wip_text).size(11).font(theme::FONT_MONO).color(if over_wip {
                p.terracotta_ink
            } else {
                p.ink_muted
            }))
            .padding([3, 7])
            .style(theme::badge_style(
                if over_wip { p.terracotta } else { p.surface },
                if over_wip { p.terracotta_ink } else { p.ink_muted },
                if over_wip { p.terracotta } else { p.border_subtle },
            )),
        ]
        .spacing(6)
        .align_y(Alignment::Center);

        if can_manage {
            col_header = col_header
                .push(
                    button(text("-").size(11))
                        .padding([2, 6])
                        .style(theme::outline_btn(p))
                        .on_press(Message::AdjustListWip(list.id.clone(), -1)),
                )
                .push(
                    button(text("+").size(11))
                        .padding([2, 6])
                        .style(theme::outline_btn(p))
                        .on_press(Message::AdjustListWip(list.id.clone(), 1)),
                );
        }

        let mut card_col = column![col_header].spacing(8);

        if over_wip {
            card_col = card_col.push(
                container(
                    text(format!(
                        "Melebihi batas WIP ({}/{})",
                        total_in_list,
                        list.wip_limit.unwrap_or(0)
                    ))
                    .size(11)
                    .color(p.danger),
                )
                .width(Length::Fill)
                .padding([5, 8])
                .style(theme::warning_box_style(p)),
            );
        }

        if is_drop_target {
            card_col = card_col.push(
                container(text("Lepaskan kartu di kolom ini").size(11).color(p.terracotta_ink))
                    .width(Length::Fill)
                    .padding([5, 8])
                    .style(theme::badge_style(p.terracotta, p.terracotta_ink, p.terracotta)),
            );
        }

        if list_cards.is_empty() {
            card_col = card_col.push(
                container(text(if is_drop_target {
                    "Lepas di sini"
                } else {
                    "Belum ada kartu"
                })
                .size(12)
                .color(p.ink_muted))
                    .width(Length::Fill)
                    .padding(14)
                    .style(theme::surface_style(p, 8.0)),
            );
        } else {
            for card in list_cards {
                let is_selected = app.selected_card_id.as_deref() == Some(card.id.as_str());
                let is_being_dragged = app.dragging_card_id.as_deref() == Some(card.id.as_str());
                let is_insert_before = is_dragging_any
                    && !is_being_dragged
                    && app.drag_hover_card_id.as_deref() == Some(card.id.as_str());
                let overdue = !card.is_completed
                    && card.due_date.map(|d| d < today).unwrap_or(false);
                let chk_done = card.checklist.iter().filter(|i| i.is_done).count();
                let chk_total = card.checklist.len();

                let mut badges = row![].spacing(5).align_y(Alignment::Center);
                if card.priority != Priority::None {
                    let (bg, fg) = priority_colors(card.priority, p);
                    badges = badges.push(
                        container(text(card.priority.label()).size(10).color(fg))
                            .padding([2, 6])
                            .style(theme::badge_style(bg, fg, bg)),
                    );
                }
                if !card.label.is_empty() {
                    badges = badges.push(
                        container(text(&card.label).size(10).color(p.ink_muted))
                            .padding([2, 6])
                            .style(theme::badge_style(p.recessed, p.ink_muted, p.border_subtle)),
                    );
                }
                if let Some(due) = card.due_date {
                    let (bg, fg) = if card.is_completed {
                        (p.olive, p.olive_ink)
                    } else if overdue {
                        (p.danger_bg, p.danger)
                    } else {
                        (p.recessed, p.ink_muted)
                    };
                    badges = badges.push(
                        container(text(due.format("%d %b").to_string()).size(10).color(fg))
                            .padding([2, 6])
                            .style(theme::badge_style(bg, fg, p.border_subtle)),
                    );
                }

                let mut meta_parts = Vec::new();
                if let Some(aid) = &card.assignee_id {
                    meta_parts.push(app.user_name(aid));
                }
                if chk_total > 0 {
                    meta_parts.push(format!("Checklist {chk_done}/{chk_total}"));
                }
                if !card.comments.is_empty() {
                    meta_parts.push(format!("{} komentar", card.comments.len()));
                }

                let mut body = column![
                    text(if card.is_completed {
                        format!("[Selesai] {}", card.title)
                    } else {
                        card.title.clone()
                    })
                    .size(13)
                    .color(if card.is_completed || is_being_dragged {
                        p.ink_muted
                    } else {
                        p.ink
                    }),
                    badges,
                ]
                .spacing(6);

                if !meta_parts.is_empty() {
                    body = body.push(text(meta_parts.join("  |  ")).size(11).color(p.ink_muted));
                }

                // Quick move buttons (< and >) tetap ada sebagai alternatif keyboard/aksesibilitas
                let mut action_row = row![].spacing(4);
                if can_edit {
                    if idx > 0 {
                        let prev_id = app.lists[idx - 1].id.clone();
                        action_row = action_row.push(
                            button(text("<").size(10))
                                .padding([3, 7])
                                .style(theme::outline_btn(p))
                                .on_press(Message::MoveCardToList(card.id.clone(), prev_id)),
                        );
                    }
                    if idx + 1 < app.lists.len() {
                        let next_id = app.lists[idx + 1].id.clone();
                        action_row = action_row.push(
                            button(text(">").size(10))
                                .padding([3, 7])
                                .style(theme::outline_btn(p))
                                .on_press(Message::MoveCardToList(card.id.clone(), next_id)),
                        );
                    }
                    action_row = action_row.push(Space::with_width(Length::Fill)).push(
                        button(text(if card.is_completed { "Buka" } else { "Selesai" }).size(10))
                            .padding([3, 7])
                            .style(if card.is_completed {
                                theme::outline_btn(p)
                            } else {
                                theme::olive_btn(p)
                            })
                            .on_press(Message::ToggleCardDone(card.id.clone(), !card.is_completed)),
                    );
                }

                let card_surface = container(body)
                    .width(Length::Fill)
                    .padding(10)
                    .style(if is_being_dragged {
                        theme::drag_placeholder_style(p)
                    } else if is_selected {
                        theme::drop_target_column_style(p)
                    } else {
                        theme::surface_style(p, 8.0)
                    });

                let draggable_surface = mouse_area(card_surface)
                    .on_press(Message::CardPointerDown(card.id.clone()))
                    .on_enter(Message::DragEnterCard(list.id.clone(), card.id.clone()))
                    .on_exit(Message::DragExitCard(card.id.clone()))
                    .interaction(if is_being_dragged {
                        mouse::Interaction::Grabbing
                    } else if can_edit {
                        mouse::Interaction::Grab
                    } else {
                        mouse::Interaction::Pointer
                    });

                let mut card_stack = column![].spacing(4);
                if is_insert_before {
                    card_stack = card_stack.push(
                        container(Space::with_height(3))
                            .width(Length::Fill)
                            .style(theme::drop_line_style(p)),
                    );
                }
                card_stack = card_stack.push(draggable_surface).push(action_row);

                card_col = card_col.push(card_stack);
            }
        }

        let col_box = container(
            scrollable(card_col)
                .height(Length::Fill)
                .style(theme::studio_scrollable(p)),
        )
            .width(Length::Fixed(290.0))
            .height(Length::Fill)
            .padding(10)
            .style(if is_drop_target {
                theme::drop_target_column_style(p)
            } else if over_wip {
                theme::surface_style(p, 10.0)
            } else {
                theme::recessed_style(p, 10.0)
            });

        let droppable_col = mouse_area(col_box)
            .on_enter(Message::DragEnterList(list.id.clone()))
            .on_exit(Message::DragExitList(list.id.clone()));

        cols = cols.push(droppable_col);
    }

    scrollable::Scrollable::with_direction(
        cols,
        scrollable::Direction::Horizontal(scrollable::Scrollbar::default()),
    )
    .height(Length::Fill)
    .width(Length::Fill)
    .style(theme::studio_scrollable(p))
    .into()
}

fn view_table<'a>(
    app: &'a KanbanApp,
    p: Palette,
    filtered_cards: &[&'a TaskCard],
    can_edit: bool,
) -> Element<'a, Message> {
    let mut rows = column![
        container(
            row![
                text("Status").size(11).color(p.ink_muted).width(Length::Fixed(70.0)),
                text("Judul Kartu").size(11).color(p.ink_muted).width(Length::FillPortion(3)),
                text("Daftar").size(11).color(p.ink_muted).width(Length::FillPortion(1)),
                text("Prioritas").size(11).color(p.ink_muted).width(Length::Fixed(90.0)),
                text("PIC / Assignee").size(11).color(p.ink_muted).width(Length::FillPortion(1)),
                text("Tenggat").size(11).color(p.ink_muted).width(Length::Fixed(100.0)),
            ]
            .spacing(10),
        )
        .width(Length::Fill)
        .padding([10, 14])
        .style(theme::recessed_style(p, 8.0)),
    ]
    .spacing(6);

    if filtered_cards.is_empty() {
        rows = rows.push(
            container(text("Tidak ada kartu yang sesuai dengan filter.").size(13).color(p.ink_muted))
                .width(Length::Fill)
                .padding(24)
                .style(theme::surface_style(p, 8.0)),
        );
    } else {
        for card in filtered_cards {
            let list_title = app
                .lists
                .iter()
                .find(|l| l.id == card.list_id)
                .map(|l| l.title.as_str())
                .unwrap_or("-");
            let assignee = card
                .assignee_id
                .as_deref()
                .map(|id| app.user_name(id))
                .unwrap_or_else(|| "Belum ditugaskan".to_string());
            let due_str = card
                .due_date
                .map(|d| d.format("%Y-%m-%d").to_string())
                .unwrap_or_else(|| "-".to_string());

            let status_btn: Element<'_, Message> = if can_edit {
                button(text(if card.is_completed { "Selesai" } else { "Aktif" }).size(11))
                    .padding([4, 8])
                    .width(Length::Fixed(70.0))
                    .style(if card.is_completed {
                        theme::olive_btn(p)
                    } else {
                        theme::outline_btn(p)
                    })
                    .on_press(Message::ToggleCardDone(card.id.clone(), !card.is_completed))
                    .into()
            } else {
                text(if card.is_completed { "Selesai" } else { "Aktif" })
                    .size(12)
                    .width(Length::Fixed(70.0))
                    .into()
            };

            rows = rows.push(
                container(
                    row![
                        status_btn,
                        button(text(&card.title).size(13))
                            .width(Length::FillPortion(3))
                            .padding([4, 6])
                            .style(theme::nav_btn(p, false))
                            .on_press(Message::OpenCard(card.id.clone())),
                        text(list_title).size(12).color(p.ink_muted).width(Length::FillPortion(1)),
                        text(card.priority.label()).size(12).color(p.ink).width(Length::Fixed(90.0)),
                        text(assignee).size(12).color(p.ink_muted).width(Length::FillPortion(1)),
                        text(due_str).size(12).color(p.ink_muted).width(Length::Fixed(100.0)),
                    ]
                    .spacing(10)
                    .align_y(Alignment::Center),
                )
                .width(Length::Fill)
                .padding([8, 14])
                .style(theme::surface_style(p, 8.0)),
            );
        }
    }

    scrollable(rows)
        .height(Length::Fill)
        .width(Length::Fill)
        .style(theme::studio_scrollable(p))
        .into()
}

fn view_calendar<'a>(
    app: &'a KanbanApp,
    p: Palette,
    filtered_cards: &[&'a TaskCard],
) -> Element<'a, Message> {
    let today = Local::now().date_naive();
    let first = NaiveDate::from_ymd_opt(app.cal_year, app.cal_month, 1).unwrap_or(today);
    let start_offset = first.weekday().num_days_from_monday() as i64;
    let grid_start = first - chrono::Duration::days(start_offset);

    let month_title = format!(
        "{} {}",
        theme::indonesian_month_name(app.cal_month),
        app.cal_year
    );

    let month_header = container(
        row![
            column![
                text(month_title).size(18).font(theme::FONT_BOLD).color(p.ink),
                text("Tenggat kartu proyek dan tanggal merah nasional Indonesia")
                    .size(11)
                    .color(p.ink_muted),
            ]
            .spacing(2),
            Space::with_width(Length::Fill),
            button(text("< Sebelumnya").size(12))
                .padding([6, 10])
                .style(theme::outline_btn(p))
                .on_press(Message::CalendarPrevMonth),
            button(text("Hari Ini").size(12))
                .padding([6, 12])
                .style(theme::ink_btn(p))
                .on_press(Message::CalendarToday),
            button(text("Berikutnya >").size(12))
                .padding([6, 10])
                .style(theme::outline_btn(p))
                .on_press(Message::CalendarNextMonth),
        ]
        .spacing(8)
        .align_y(Alignment::Center),
    )
    .width(Length::Fill)
    .padding([10, 14])
    .style(theme::surface_style(p, 10.0));

    let day_headers = container(
        row![
            text("SENIN").size(10).font(theme::FONT_SEMIBOLD).color(p.ink_muted).width(Length::Fill),
            text("SELASA").size(10).font(theme::FONT_SEMIBOLD).color(p.ink_muted).width(Length::Fill),
            text("RABU").size(10).font(theme::FONT_SEMIBOLD).color(p.ink_muted).width(Length::Fill),
            text("KAMIS").size(10).font(theme::FONT_SEMIBOLD).color(p.ink_muted).width(Length::Fill),
            text("JUMAT").size(10).font(theme::FONT_SEMIBOLD).color(p.ink_muted).width(Length::Fill),
            text("SABTU").size(10).font(theme::FONT_SEMIBOLD).color(p.danger).width(Length::Fill),
            text("MINGGU").size(10).font(theme::FONT_SEMIBOLD).color(p.danger).width(Length::Fill),
        ]
        .spacing(6),
    )
    .width(Length::Fill)
    .padding([8, 10])
    .style(theme::recessed_style(p, 8.0));

    let mut weeks = column![month_header, day_headers].spacing(6);

    // 6 baris penuh agar bulan 31 hari yang mulai Sabtu/Minggu tidak terpotong
    for w in 0..6 {
        let mut week_row = row![].spacing(6);
        for d in 0..7 {
            let day = grid_start + chrono::Duration::days(w * 7 + d);
            let in_month = day.month() == app.cal_month;
            let is_today = day == today;
            let hol = holiday_name(day);
            let day_cards: Vec<&TaskCard> = filtered_cards
                .iter()
                .copied()
                .filter(|c| c.due_date == Some(day))
                .collect();

            let day_num_widget: Element<'_, Message> = if is_today {
                container(
                    text(format!("{}", day.day()))
                        .size(11)
                        .font(theme::FONT_BOLD)
                        .color(p.terracotta_ink),
                )
                .padding([2, 7])
                .style(theme::badge_style(p.terracotta, p.terracotta_ink, p.terracotta))
                .into()
            } else {
                text(format!("{}", day.day()))
                    .size(12)
                    .font(if in_month { theme::FONT_SEMIBOLD } else { iced::Font::DEFAULT })
                    .color(if hol.is_some() || d >= 5 {
                        p.danger
                    } else if in_month {
                        p.ink
                    } else {
                        p.ink_muted
                    })
                    .into()
            };

            let mut day_head = row![day_num_widget, Space::with_width(Length::Fill)].align_y(Alignment::Center);
            if !day_cards.is_empty() {
                day_head = day_head.push(
                    text(format!("{} kartu", day_cards.len()))
                        .size(10)
                        .font(theme::FONT_MONO)
                        .color(p.ink_muted),
                );
            }

            let mut cell = column![day_head].spacing(4);

            if let Some(hname) = hol {
                cell = cell.push(
                    container(text(hname).size(10).color(p.danger))
                        .width(Length::Fill)
                        .padding([2, 5])
                        .style(theme::badge_style(p.danger_bg, p.danger, p.danger)),
                );
            }
            for c in day_cards.iter().take(3) {
                cell = cell.push(
                    button(
                        text(if c.is_completed {
                            format!("[OK] {}", c.title)
                        } else {
                            c.title.clone()
                        })
                        .size(10),
                    )
                    .width(Length::Fill)
                    .padding([3, 6])
                    .style(if c.is_completed {
                        theme::olive_btn(p)
                    } else if c.priority == Priority::Urgent || c.priority == Priority::High {
                        theme::primary_btn(p)
                    } else {
                        theme::outline_btn(p)
                    })
                    .on_press(Message::OpenCard(c.id.clone())),
                );
            }
            if day_cards.len() > 3 {
                cell = cell.push(
                    text(format!("+{} kartu lagi", day_cards.len() - 3))
                        .size(10)
                        .color(p.ink_muted),
                );
            }

            week_row = week_row.push(
                container(cell)
                    .width(Length::Fill)
                    .height(Length::Fixed(108.0))
                    .padding(7)
                    .style(theme::calendar_cell_style(p, in_month, is_today, hol.is_some())),
            );
        }
        weeks = weeks.push(week_row);
    }

    // Panel kanan: Tanggal merah bulan ini + Kartu tanpa tenggat
    let month_holidays: Vec<_> = indonesian_holidays(app.cal_year)
        .into_iter()
        .filter(|h| h.date.month() == app.cal_month)
        .collect();
    let undated: Vec<&TaskCard> = filtered_cards
        .iter()
        .copied()
        .filter(|c| c.due_date.is_none())
        .collect();

    let mut side = column![
        text("Libur Nasional Bulan Ini")
            .size(13)
            .font(theme::FONT_SEMIBOLD)
            .color(p.ink),
    ]
    .spacing(6);

    if month_holidays.is_empty() {
        side = side.push(text("Tidak ada tanggal merah bulan ini.").size(11).color(p.ink_muted));
    } else {
        for h in month_holidays {
            side = side.push(
                container(
                    row![
                        text(h.date.format("%d %b").to_string())
                            .size(11)
                            .font(theme::FONT_MONO)
                            .color(p.danger)
                            .width(Length::Fixed(48.0)),
                        text(h.name).size(11).color(p.ink),
                    ]
                    .spacing(6),
                )
                .width(Length::Fill)
                .padding([5, 8])
                .style(theme::surface_style(p, 6.0)),
            );
        }
    }

    side = side
        .push(rule::Rule::horizontal(1).style(theme::studio_rule(p)))
        .push(
            text(format!("Kartu Tanpa Tenggat ({})", undated.len()))
                .size(13)
                .font(theme::FONT_SEMIBOLD)
                .color(p.ink),
        );

    if undated.is_empty() {
        side = side.push(
            text("Semua kartu sudah memiliki tanggal jatuh tempo.")
                .size(11)
                .color(p.ink_muted),
        );
    } else {
        for c in undated {
            side = side.push(
                button(
                    column![
                        text(&c.title).size(12).color(p.ink),
                        text(c.priority.label()).size(10).color(p.ink_muted),
                    ]
                    .spacing(2),
                )
                .width(Length::Fill)
                .padding([7, 9])
                .style(theme::outline_btn(p))
                .on_press(Message::OpenCard(c.id.clone())),
            );
        }
    }

    row![
        scrollable(weeks)
            .height(Length::Fill)
            .width(Length::Fill)
            .style(theme::studio_scrollable(p)),
        container(
            scrollable(side)
                .height(Length::Fill)
                .style(theme::studio_scrollable(p)),
        )
        .width(Length::Fixed(248.0))
        .height(Length::Fill)
        .padding(12)
        .style(theme::recessed_style(p, 10.0)),
    ]
    .spacing(12)
    .height(Length::Fill)
    .into()
}

fn view_card_detail<'a>(
    app: &'a KanbanApp,
    p: Palette,
    card: &'a TaskCard,
    can_manage: bool,
    can_edit: bool,
) -> Element<'a, Message> {
    let mut assignee_options = vec![UserOption {
        id: String::new(),
        label: "Belum ditugaskan".to_string(),
    }];
    for u in &app.users {
        assignee_options.push(UserOption {
            id: u.id.clone(),
            label: format!("{} ({})", u.name, u.role.label()),
        });
    }
    let selected_assignee = assignee_options
        .iter()
        .find(|o| {
            app.edit_assignee_id.as_deref().unwrap_or("") == o.id.as_str()
        })
        .cloned();

    let mut content = column![
        row![
            text("Detail Kartu").size(16).font(theme::FONT_BOLD).color(p.ink),
            Space::with_width(Length::Fill),
            button(text("Tutup").size(12))
                .padding([5, 10])
                .style(theme::outline_btn(p))
                .on_press(Message::CloseCard),
        ]
        .align_y(Alignment::Center),
        rule::Rule::horizontal(1).style(theme::studio_rule(p)),
        text("Judul").size(11).color(p.ink_muted),
        text_input("Judul kartu", &app.edit_title)
            .on_input(Message::EditCardTitle)
            .padding(8)
            .style(theme::studio_input(p)),
        text("Deskripsi").size(11).color(p.ink_muted),
        text_input("Catatan tugas...", &app.edit_desc)
            .on_input(Message::EditCardDesc)
            .padding(8)
            .style(theme::studio_input(p)),
        row![
            column![
                text("Prioritas").size(11).color(p.ink_muted),
                pick_list(
                    Priority::ALL.as_slice(),
                    Some(app.edit_priority),
                    Message::EditCardPriority,
                )
                .padding(7)
                .text_size(12)
                .width(Length::Fill)
                .style(theme::studio_pick_list(p))
                .menu_style(theme::studio_menu(p)),
            ]
            .spacing(4)
            .width(Length::Fill),
            column![
                text("Tenggat (YYYY-MM-DD)").size(11).color(p.ink_muted),
                text_input("2026-12-30", &app.edit_due)
                    .on_input(Message::EditCardDue)
                    .padding(7)
                    .style(theme::studio_input(p)),
            ]
            .spacing(4)
            .width(Length::Fill),
        ]
        .spacing(8),
        row![
            text("Atur cepat:").size(10).color(p.ink_muted),
            button(text("Hari ini").size(10))
                .padding([3, 7])
                .style(theme::outline_btn(p))
                .on_press(Message::QuickSetCardDue(Some(0))),
            button(text("+1 hr").size(10))
                .padding([3, 7])
                .style(theme::outline_btn(p))
                .on_press(Message::QuickSetCardDue(Some(1))),
            button(text("+3 hr").size(10))
                .padding([3, 7])
                .style(theme::outline_btn(p))
                .on_press(Message::QuickSetCardDue(Some(3))),
            button(text("+7 hr").size(10))
                .padding([3, 7])
                .style(theme::outline_btn(p))
                .on_press(Message::QuickSetCardDue(Some(7))),
            button(text("Hapus").size(10))
                .padding([3, 7])
                .style(theme::outline_btn(p))
                .on_press(Message::QuickSetCardDue(None)),
        ]
        .spacing(4)
        .align_y(Alignment::Center),
        text("Penanggung Jawab Kartu").size(11).color(p.ink_muted),
        pick_list(assignee_options, selected_assignee, Message::EditCardAssignee)
            .padding(7)
            .text_size(12)
            .width(Length::Fill)
            .style(theme::studio_pick_list(p))
            .menu_style(theme::studio_menu(p)),
        row![
            column![
                text("Label").size(11).color(p.ink_muted),
                text_input("Backend / QA / Desain", &app.edit_label)
                    .on_input(Message::EditCardLabel)
                    .padding(7)
                    .style(theme::studio_input(p)),
            ]
            .spacing(4)
            .width(Length::Fill),
            column![
                text("Lampiran (Google Drive URL)").size(11).color(p.ink_muted),
                text_input("https://drive.google.com/...", &app.edit_attachment)
                    .on_input(Message::EditCardAttachment)
                    .padding(7)
                    .style(theme::studio_input(p)),
            ]
            .spacing(4)
            .width(Length::Fill),
        ]
        .spacing(8),
    ]
    .spacing(8);

    if can_edit {
        let mut save_row = row![
            button(text("Simpan Perubahan").size(12))
                .padding([8, 14])
                .style(theme::primary_btn(p))
                .on_press(Message::SaveCardEdits),
            button(text(if card.is_completed { "Batal Selesai" } else { "Tandai Selesai" }).size(12))
                .padding([8, 12])
                .style(theme::olive_btn(p))
                .on_press(Message::ToggleCardDone(card.id.clone(), !card.is_completed)),
        ]
        .spacing(8);

        if can_manage {
            save_row = save_row.push(Space::with_width(Length::Fill)).push(
                button(text("Hapus Kartu").size(12))
                    .padding([8, 10])
                    .style(theme::danger_btn(p))
                    .on_press(Message::DeleteCard(card.id.clone())),
            );
        }
        content = content.push(save_row);
    }

    // Checklist section
    content = content.push(
        text(format!(
            "Checklist ({}/{})",
            card.checklist.iter().filter(|i| i.is_done).count(),
            card.checklist.len()
        ))
        .size(13)
        .color(p.ink),
    );
    for item in &card.checklist {
        let item_id = item.id.clone();
        let item_id_del = item.id.clone();
        content = content.push(
            row![
                checkbox(&item.title, item.is_done)
                    .text_size(12)
                    .style(theme::studio_checkbox(p))
                    .on_toggle(move |v| Message::ToggleChecklistItem(item_id.clone(), v)),
                Space::with_width(Length::Fill),
                button(text("x").size(11))
                    .padding([2, 6])
                    .style(theme::outline_btn(p))
                    .on_press(Message::DeleteChecklistItem(item_id_del)),
            ]
            .align_y(Alignment::Center)
            .spacing(6),
        );
    }
    if can_edit {
        content = content.push(
            row![
                text_input("Tambah item checklist...", &app.new_checklist_title)
                    .on_input(Message::NewChecklistInput)
                    .on_submit(Message::SubmitChecklistItem)
                    .padding(7)
                    .style(theme::studio_input(p)),
                button(text("+").size(12))
                    .padding([7, 11])
                    .style(theme::ink_btn(p))
                    .on_press(Message::SubmitChecklistItem),
            ]
            .spacing(6),
        );
    }

    // Comments section (Bos, Manajemen, HRD, PM, Programmer semua boleh komentar)
    content = content.push(
        text(format!("Komentar ({})", card.comments.len()))
            .size(13)
            .color(p.ink),
    );
    for cm in &card.comments {
        let author = app.user_name(&cm.user_id);
        let is_mine = cm.user_id == app.current_user_id;
        let mut head = row![
            text(author).size(12).color(p.ink),
            text(&cm.created_at).size(11).color(p.ink_muted),
            Space::with_width(Length::Fill),
        ]
        .spacing(6)
        .align_y(Alignment::Center);
        if is_mine {
            head = head.push(
                button(text("Hapus").size(10))
                    .padding([2, 6])
                    .style(theme::danger_btn(p))
                    .on_press(Message::DeleteComment(cm.id.clone())),
            );
        }
        content = content.push(
            container(column![head, text(&cm.body).size(12).color(p.ink)].spacing(4))
                .width(Length::Fill)
                .padding(8)
                .style(theme::recessed_style(p, 8.0)),
        );
    }

    content = content.push(
        row![
            text_input("Tulis komentar atau arahan...", &app.new_comment_body)
                .on_input(Message::NewCommentInput)
                .on_submit(Message::SubmitComment)
                .padding(7)
                .style(theme::studio_input(p)),
            button(text("Kirim").size(12))
                .padding([7, 12])
                .style(theme::primary_btn(p))
                .on_press(Message::SubmitComment),
        ]
        .spacing(6),
    );

    container(
        scrollable(content)
            .height(Length::Fill)
            .style(theme::studio_scrollable(p)),
    )
        .width(Length::Fixed(370.0))
        .height(Length::Fill)
        .padding(14)
        .style(theme::modal_card_style(p))
        .into()
}

fn mode_tab<'a>(
    p: Palette,
    label: &'a str,
    active: bool,
    mode: BoardMode,
) -> Element<'a, Message> {
    button(text(label).size(12))
        .padding([7, 12])
        .style(if active { theme::ink_btn(p) } else { theme::outline_btn(p) })
        .on_press(Message::SetBoardMode(mode))
        .into()
}

fn prio_chip<'a>(
    p: Palette,
    label: &'a str,
    active: bool,
    prio: Option<Priority>,
) -> Element<'a, Message> {
    button(text(label).size(11))
        .padding([5, 9])
        .style(if active {
            theme::primary_btn(p)
        } else {
            theme::outline_btn(p)
        })
        .on_press(Message::SetPriorityFilter(prio))
        .into()
}

fn priority_colors(prio: Priority, p: Palette) -> (iced::Color, iced::Color) {
    match prio {
        Priority::Urgent => (p.danger, iced::Color::WHITE),
        Priority::High => (p.terracotta, p.terracotta_ink),
        Priority::Medium => (p.ink, p.canvas),
        Priority::Low => (p.recessed, p.ink),
        Priority::None => (p.recessed, p.ink_muted),
    }
}
