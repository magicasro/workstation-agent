//! Cross-platform utilities for handling platform-specific behavior.
//!
//! These utilities are provided for apps built on this template.
//! They may not be used within the template itself.
//!
//! This module provides utilities for writing cross-platform Rust code in Tauri apps.
//! Use conditional compilation (`#[cfg(target_os = "...")]`) for platform-specific behavior.

// Allow unused code - these utilities are for apps built on this template
#![allow(dead_code, unused_imports)]

pub use workstation_agent_core::platform::{
    current_platform, is_linux, is_macos, is_windows, normalize_path_for_serialization,
};
