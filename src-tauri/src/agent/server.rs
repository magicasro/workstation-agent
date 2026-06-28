use crate::agent::config::{self, AgentConfig};
use crate::agent::files;
use crate::agent::projects::{self, DevProject};
use crate::agent::shell;
use axum::{
    extract::{Query, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Redirect},
    routing::{get, post},
    Json, Router,
};
use serde::{Deserialize, Serialize};
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::{Arc, RwLock};
use tower_http::cors::CorsLayer;

#[derive(Clone)]
pub struct AgentState {
    pub config: Arc<RwLock<AgentConfig>>,
    #[allow(dead_code)]
    pub app_data_dir: PathBuf,
}

#[derive(Debug, Serialize)]
struct HealthResponse {
    ok: bool,
    service: &'static str,
}

#[derive(Debug, Serialize)]
struct StatusResponse {
    hostname: String,
    port: u16,
    tailscale_ip: Option<String>,
    tailscale_dns: Option<String>,
    serve_https_url: Option<String>,
    pwa_url: Option<String>,
    bind_addresses: Vec<String>,
    roots: Vec<String>,
    version: String,
}

#[derive(Debug, Deserialize)]
struct FilesQuery {
    path: Option<String>,
}

#[derive(Debug, Deserialize)]
struct ShellRequest {
    command: String,
}

fn authorize(headers: &HeaderMap, token: &str) -> bool {
    let Some(auth_header) = headers.get("authorization") else {
        return false;
    };
    let Ok(auth_value) = auth_header.to_str() else {
        return false;
    };
    auth_value == format!("Bearer {token}")
}

fn build_router(state: AgentState) -> Router {
    Router::new()
        .route("/", get(root))
        .route("/health", get(health))
        .route("/api/status", get(status))
        .route("/api/files", get(list_files))
        .route("/api/projects", get(list_projects))
        .route("/api/shell", post(run_shell))
        .layer(
            CorsLayer::permissive()
                // Chrome Private Network Access / Local Network Access preflight
                .allow_private_network(true),
        )
        .with_state(state)
}

async fn root(State(state): State<AgentState>) -> impl IntoResponse {
    let config = match state.config.read() {
        Ok(config) => config.clone(),
        Err(_) => return StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    };

    if let Some(pwa_url) = config.pwa_url.filter(|url| !url.is_empty()) {
        return Redirect::temporary(&pwa_url).into_response();
    }

    let serve_url =
        config::tailscale_serve_https_url().unwrap_or_else(|| "nenastavene".to_string());
    let html = format!(
        r#"<!DOCTYPE html>
<html lang="sk"><head><meta charset="utf-8"><title>Workstation Agent</title></head>
<body style="font-family:system-ui;background:#0f172a;color:#e2e8f0;padding:2rem">
<h1>Workstation Agent</h1>
<p>API bezi. Otvor PWA na Vercel a zadaj token.</p>
<p>Tailscale: <code>{serve_url}</code></p>
<ul>
<li><a href="/health">/health</a></li>
</ul>
</body></html>"#
    );

    (
        StatusCode::OK,
        [(header::CONTENT_TYPE, "text/html; charset=utf-8")],
        html,
    )
        .into_response()
}

async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        ok: true,
        service: "workstation-agent",
    })
}

async fn status(
    State(state): State<AgentState>,
    headers: HeaderMap,
) -> Result<Json<StatusResponse>, StatusCode> {
    let config = state
        .config
        .read()
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    if !authorize(&headers, &config.token) {
        return Err(StatusCode::UNAUTHORIZED);
    }

    let port = config.port;
    Ok(Json(StatusResponse {
        hostname: config::hostname(),
        port,
        tailscale_ip: config::tailscale_ip(),
        tailscale_dns: config::tailscale_dns_name(),
        serve_https_url: config::tailscale_serve_https_url(),
        pwa_url: config.pwa_url.clone(),
        bind_addresses: config::resolve_bind_addresses(port),
        roots: config.roots.clone(),
        version: env!("CARGO_PKG_VERSION").to_string(),
    }))
}

async fn list_files(
    State(state): State<AgentState>,
    headers: HeaderMap,
    Query(query): Query<FilesQuery>,
) -> Result<Json<Vec<files::FileEntry>>, (StatusCode, String)> {
    let config = state
        .config
        .read()
        .map_err(|_| (StatusCode::INTERNAL_SERVER_ERROR, "Lock error".to_string()))?;
    if !authorize(&headers, &config.token) {
        return Err((StatusCode::UNAUTHORIZED, "Unauthorized".to_string()));
    }

    let path = query.path.unwrap_or_default();
    files::list_directory(&config.roots, &path)
        .map(Json)
        .map_err(|e| (StatusCode::BAD_REQUEST, e))
}

async fn list_projects(
    State(state): State<AgentState>,
    headers: HeaderMap,
) -> Result<Json<Vec<DevProject>>, (StatusCode, String)> {
    let config = state
        .config
        .read()
        .map_err(|_| (StatusCode::INTERNAL_SERVER_ERROR, "Lock error".to_string()))?;
    if !authorize(&headers, &config.token) {
        return Err((StatusCode::UNAUTHORIZED, "Unauthorized".to_string()));
    }

    projects::list_projects(&config.roots)
        .map(Json)
        .map_err(|e| (StatusCode::BAD_REQUEST, e))
}

async fn run_shell(
    State(state): State<AgentState>,
    headers: HeaderMap,
    Json(body): Json<ShellRequest>,
) -> Result<Json<shell::CommandResult>, (StatusCode, String)> {
    let config = state
        .config
        .read()
        .map_err(|_| (StatusCode::INTERNAL_SERVER_ERROR, "Lock error".to_string()))?;
    if !authorize(&headers, &config.token) {
        return Err((StatusCode::UNAUTHORIZED, "Unauthorized".to_string()));
    }

    shell::run_powershell(&body.command)
        .map(Json)
        .map_err(|e| (StatusCode::BAD_REQUEST, e))
}

async fn run_server_on_addr(state: AgentState, addr: SocketAddr) -> Result<(), String> {
    let app = build_router(state);
    log::info!("Agent HTTP server listening on {addr}");

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .map_err(|e| format!("Failed to bind agent on {addr}: {e}"))?;

    axum::serve(listener, app)
        .await
        .map_err(|e| format!("Agent server error on {addr}: {e}"))
}

pub async fn run_server(state: AgentState) -> Result<(), String> {
    let port = state
        .config
        .read()
        .map_err(|e| format!("Lock error: {e}"))?
        .port;
    let bind_targets = config::resolve_bind_addresses(port);

    let mut tasks = Vec::new();
    for target in bind_targets {
        let addr: SocketAddr = target
            .parse()
            .map_err(|e| format!("Invalid bind address {target}: {e}"))?;
        let listener_state = AgentState {
            config: Arc::clone(&state.config),
            app_data_dir: state.app_data_dir.clone(),
        };
        tasks.push(tokio::spawn(async move {
            if let Err(error) = run_server_on_addr(listener_state, addr).await {
                log::error!("{error}");
            }
        }));
    }

    for task in tasks {
        let _ = task.await;
    }
    Ok(())
}

pub fn start_agent_server(app_data_dir: PathBuf, config: AgentConfig) {
    let state = AgentState {
        config: Arc::new(RwLock::new(config)),
        app_data_dir,
    };

    tauri::async_runtime::spawn(async move {
        if let Err(error) = run_server(state).await {
            log::error!("Agent server stopped: {error}");
        }
    });
}
