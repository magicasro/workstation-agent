//! Pure Rust utilities testable without the Tauri runtime.
//! Used by the main tauri-starter crate and run via `cargo test -p tauri-starter-core`.

pub mod platform;
pub mod preferences;
pub mod validation;

pub use validation::{validate_filename, validate_string_input, validate_theme};
