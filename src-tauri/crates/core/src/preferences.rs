use serde::{Deserialize, Serialize};

/// Application preferences that persist to disk.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppPreferences {
    pub theme: String,
    pub quick_pane_shortcut: Option<String>,
    pub language: Option<String>,
}

impl Default for AppPreferences {
    fn default() -> Self {
        Self {
            theme: "system".to_string(),
            quick_pane_shortcut: None,
            language: None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_preferences_use_system_theme() {
        let prefs = AppPreferences::default();
        assert_eq!(prefs.theme, "system");
        assert!(prefs.quick_pane_shortcut.is_none());
        assert!(prefs.language.is_none());
    }
}
