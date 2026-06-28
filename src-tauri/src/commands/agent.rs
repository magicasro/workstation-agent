use crate::agent::config::{self, AgentConfig};
use crate::agent::files::{self, FileEntry};
use crate::agent::projects::{self, DevProject};
use crate::agent::shell::{self, CommandResult};
use serde::Serialize;
use specta::Type;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, Serialize, Type)]
pub struct AgentStatus {
    pub running: bool,
    pub port: u16,
    pub hostname: String,
    pub tailscale_ip: Option<String>,
    pub tailscale_dns: Option<String>,
    pub serve_https_url: Option<String>,
    pub pwa_url: Option<String>,
    pub token: String,
    pub roots: Vec<String>,
    pub bind_addresses: Vec<String>,
    pub health_url: String,
    pub local_health_url: String,
}

fn app_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {e}"))
}

fn build_status(config: &AgentConfig) -> AgentStatus {
    let tailscale_ip = config::tailscale_ip();
    let health_host = tailscale_ip
        .clone()
        .unwrap_or_else(|| "127.0.0.1".to_string());

    AgentStatus {
        running: true,
        port: config.port,
        hostname: config::hostname(),
        tailscale_ip: tailscale_ip.clone(),
        tailscale_dns: config::tailscale_dns_name(),
        serve_https_url: config::tailscale_serve_https_url(),
        pwa_url: config.pwa_url.clone(),
        token: config.token.clone(),
        roots: config.roots.clone(),
        bind_addresses: config::resolve_bind_addresses(config.port),
        local_health_url: format!("http://127.0.0.1:{}", config.port),
        health_url: format!("http://{health_host}:{}", config.port),
    }
}

#[tauri::command]
#[specta::specta]
pub async fn get_agent_status(app: AppHandle) -> Result<AgentStatus, String> {
    let dir = app_data_dir(&app)?;
    let config = config::load_or_create(&dir)?;
    Ok(build_status(&config))
}

#[tauri::command]
#[specta::specta]
pub async fn regenerate_agent_token(app: AppHandle) -> Result<AgentStatus, String> {
    let dir = app_data_dir(&app)?;
    config::regenerate_token(&dir)?;
    let config = config::load_or_create(&dir)?;
    Ok(build_status(&config))
}

#[tauri::command]
#[specta::specta]
pub async fn list_dev_projects(app: AppHandle) -> Result<Vec<DevProject>, String> {
    let dir = app_data_dir(&app)?;
    let config = config::load_or_create(&dir)?;
    projects::list_projects(&config.roots)
}

#[tauri::command]
#[specta::specta]
pub async fn list_agent_files(
    app: AppHandle,
    path: Option<String>,
) -> Result<Vec<FileEntry>, String> {
    let dir = app_data_dir(&app)?;
    let config = config::load_or_create(&dir)?;
    files::list_directory(&config.roots, &path.unwrap_or_default())
}

#[tauri::command]
#[specta::specta]
pub async fn run_agent_command(app: AppHandle, command: String) -> Result<CommandResult, String> {
    let _ = app;
    shell::run_powershell(&command)
}
