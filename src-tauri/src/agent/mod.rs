//! Remote agent HTTP server for Tailscale / local control plane.

pub mod config;
pub mod files;
pub mod projects;
pub mod server;
pub mod shell;

pub use server::start_agent_server;
