use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use uuid::Uuid;

pub const DEFAULT_AGENT_PORT: u16 = 17890;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentConfig {
    pub token: String,
    pub port: u16,
    pub roots: Vec<String>,
    #[serde(default)]
    pub pwa_url: Option<String>,
}

impl Default for AgentConfig {
    fn default() -> Self {
        Self {
            token: Uuid::new_v4().to_string(),
            port: DEFAULT_AGENT_PORT,
            roots: default_roots(),
            pwa_url: None,
        }
    }
}

pub fn resolve_bind_addresses(port: u16) -> Vec<String> {
    let mut addresses = vec!["127.0.0.1".to_string()];
    if let Some(ip) = tailscale_ip() {
        if !addresses.iter().any(|addr| addr == &ip) {
            addresses.push(ip);
        }
    }
    addresses
        .into_iter()
        .map(|ip| format!("{ip}:{port}"))
        .collect()
}

pub fn default_roots() -> Vec<String> {
    let mut roots = Vec::new();
    if let Ok(dev) = std::env::var("DEV_ROOT") {
        roots.push(dev);
    } else {
        roots.push(r"C:\Dev".to_string());
    }

    if let Ok(userprofile) = std::env::var("USERPROFILE") {
        roots.push(format!(r"{userprofile}\Desktop\Dev Workstation"));
    }

    roots
        .into_iter()
        .filter(|path| std::path::Path::new(path).exists())
        .collect()
}

pub fn config_path(app_data_dir: &std::path::Path) -> PathBuf {
    app_data_dir.join("agent-config.json")
}

pub fn load_or_create(app_data_dir: &Path) -> Result<AgentConfig, String> {
    std::fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Failed to create app data directory: {e}"))?;

    let path = config_path(app_data_dir);
    if path.exists() {
        let contents = std::fs::read_to_string(&path)
            .map_err(|e| format!("Failed to read agent config: {e}"))?;
        let mut config: AgentConfig = serde_json::from_str(&contents)
            .map_err(|e| format!("Failed to parse agent config: {e}"))?;
        if config.roots.is_empty() {
            config.roots = default_roots();
        }
        return Ok(config);
    }

    let config = AgentConfig::default();
    save(app_data_dir, &config)?;
    Ok(config)
}

pub fn save(app_data_dir: &Path, config: &AgentConfig) -> Result<(), String> {
    let path = config_path(app_data_dir);
    let contents = serde_json::to_string_pretty(config)
        .map_err(|e| format!("Failed to serialize agent config: {e}"))?;
    std::fs::write(path, contents).map_err(|e| format!("Failed to write agent config: {e}"))
}

pub fn regenerate_token(app_data_dir: &Path) -> Result<String, String> {
    let mut config = load_or_create(app_data_dir)?;
    config.token = Uuid::new_v4().to_string();
    save(app_data_dir, &config)?;
    Ok(config.token.clone())
}

pub fn tailscale_ip() -> Option<String> {
    let output = std::process::Command::new("tailscale")
        .args(["ip", "-4"])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let ip = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if ip.is_empty() {
        None
    } else {
        Some(ip)
    }
}

pub fn hostname() -> String {
    std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .unwrap_or_else(|_| "workstation".to_string())
}

pub fn tailscale_dns_name() -> Option<String> {
    let output = std::process::Command::new("tailscale")
        .args(["status", "--json"])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let json: serde_json::Value = serde_json::from_slice(&output.stdout).ok()?;
    json.pointer("/Self/DNSName")
        .and_then(|value| value.as_str())
        .map(|name| name.trim_end_matches('.').to_string())
}

pub fn tailscale_serve_https_url() -> Option<String> {
    tailscale_dns_name().map(|dns| format!("https://{dns}"))
}
