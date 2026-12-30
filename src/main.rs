use iced::window;
use kanban_studio::ui::app::{KanbanApp, LOGO_PNG_BYTES};

fn main() -> iced::Result {
    let icon = window::icon::from_file_data(LOGO_PNG_BYTES, None).ok();
    iced::application(KanbanApp::title, KanbanApp::update, KanbanApp::view)
        .theme(KanbanApp::theme)
        .subscription(KanbanApp::subscription)
        .window(window::Settings {
            size: iced::Size::new(1360.0, 860.0),
            icon,
            ..Default::default()
        })
        .run_with(KanbanApp::init)
}
