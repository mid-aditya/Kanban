use kanban_studio::ui::app::KanbanApp;

fn main() -> iced::Result {
    iced::application(KanbanApp::title, KanbanApp::update, KanbanApp::view)
        .theme(KanbanApp::theme)
        .window_size((1360.0, 860.0))
        .run_with(KanbanApp::init)
}
