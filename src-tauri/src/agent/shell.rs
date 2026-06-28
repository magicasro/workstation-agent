use serde::Serialize;
use specta::Type;
use std::process::Command;

#[derive(Debug, Clone, Serialize, Type)]
pub struct CommandResult {
    pub stdout: String,
    pub stderr: String,
    pub exit_code: i32,
}

const ALLOWED_PREFIXES: &[&str] = &[
    "dir ",
    "dir",
    "Get-ChildItem",
    "Get-Location",
    "pwd",
    "git ",
    "git",
    "pnpm ",
    "pnpm",
    "npm ",
    "npm",
    "node ",
    "node",
    "docker ",
    "docker",
    "tailscale ",
    "tailscale",
    "wsl ",
    "wsl",
    "pwsh ",
    "cargo ",
    "rustc ",
    "vercel ",
    "gh ",
];

const BLOCKED_SNIPPETS: &[&str] = &[
    "remove-item",
    "del ",
    "rm ",
    "rmdir",
    "format ",
    "shutdown",
    "restart-computer",
    "stop-computer",
    "diskpart",
    ":(){",
];

pub fn is_command_allowed(command: &str) -> bool {
    let trimmed = command.trim();
    if trimmed.is_empty() || trimmed.len() > 500 {
        return false;
    }

    let lower = trimmed.to_lowercase();
    if BLOCKED_SNIPPETS
        .iter()
        .any(|snippet| lower.contains(snippet))
    {
        return false;
    }

    ALLOWED_PREFIXES
        .iter()
        .any(|prefix| trimmed.starts_with(prefix))
}

pub fn run_powershell(command: &str) -> Result<CommandResult, String> {
    if !is_command_allowed(command) {
        return Err(
            "Command blocked by allowlist. Allowed: git, pnpm, npm, docker, tailscale, dir, wsl..."
                .to_string(),
        );
    }

    let output = Command::new("pwsh")
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            &format!("$OutputEncoding = [Console]::OutputEncoding; {command}"),
        ])
        .output()
        .map_err(|e| format!("Failed to execute command: {e}"))?;

    Ok(CommandResult {
        stdout: String::from_utf8_lossy(&output.stdout).to_string(),
        stderr: String::from_utf8_lossy(&output.stderr).to_string(),
        exit_code: output.status.code().unwrap_or(-1),
    })
}
