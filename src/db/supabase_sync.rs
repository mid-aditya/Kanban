use std::env;
use std::fs;
use std::path::Path;

#[derive(Debug, Clone)]
pub struct BackendConfig {
    pub db_path: String,
    pub supabase_url: Option<String>,
    pub supabase_anon_key: Option<String>,
    pub google_oauth_client_id: Option<String>,
    pub google_drive_folder_id: Option<String>,
}

impl BackendConfig {
    /// Memuat konfigurasi dari environment dan file `.env` lokal bila ada.
    pub fn load() -> Self {
        let mut file_vars = std::collections::HashMap::new();
        if let Ok(content) = fs::read_to_string(Path::new(".env")) {
            for line in content.lines() {
                let trimmed = line.trim();
                if trimmed.is_empty() || trimmed.starts_with('#') {
                    continue;
                }
                if let Some((k, v)) = trimmed.split_once('=') {
                    let val = v.trim().trim_matches('"').trim_matches('\'').to_string();
                    if !val.is_empty() {
                        file_vars.insert(k.trim().to_string(), val);
                    }
                }
            }
        }

        let get = |key: &str| -> Option<String> {
            env::var(key)
                .ok()
                .filter(|v| !v.trim().is_empty())
                .or_else(|| file_vars.get(key).cloned())
        };

        Self {
            db_path: get("KANBAN_DB_PATH").unwrap_or_else(|| "data/kanban_studio.db".to_string()),
            supabase_url: get("SUPABASE_URL"),
            supabase_anon_key: get("SUPABASE_ANON_KEY"),
            google_oauth_client_id: get("GOOGLE_OAUTH_CLIENT_ID"),
            google_drive_folder_id: get("GOOGLE_DRIVE_ATTACHMENTS_FOLDER_ID"),
        }
    }

    pub fn is_supabase_configured(&self) -> bool {
        self.supabase_url.is_some() && self.supabase_anon_key.is_some()
    }

    pub fn is_google_configured(&self) -> bool {
        self.google_oauth_client_id.is_some()
    }

    pub fn mode_label(&self) -> &'static str {
        if self.is_supabase_configured() {
            "SQLite Lokal + Siap Sync Supabase"
        } else {
            "SQLite Lokal (Offline-First)"
        }
    }

    /// URL otorisasi OAuth 2.0 Desktop App (PKCE) untuk login Google + akses Google Drive lampiran.
    pub fn google_oauth_authorize_url(&self, redirect_port: u16, code_challenge: &str) -> Option<String> {
        let client_id = self.google_oauth_client_id.as_ref()?;
        Some(format!(
            "https://accounts.google.com/o/oauth2/v2/auth?client_id={client_id}&redirect_uri=http%3A%2F%2F127.0.0.1%3A{redirect_port}%2Fcallback&response_type=code&scope=openid%20email%20profile%20https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fdrive.file&access_type=offline&code_challenge={code_challenge}&code_challenge_method=S256"
        ))
    }
}
