use serde::Serialize;
use specta::Type;
use std::path::{Component, Path, PathBuf};

#[derive(Debug, Clone, Serialize, Type)]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    /// i64 because tauri-specta cannot export u64 to TypeScript.
    pub size_bytes: Option<i64>,
}

pub fn resolve_allowed_path(roots: &[String], requested: &str) -> Result<PathBuf, String> {
    let requested_path = PathBuf::from(requested);
    let canonical = if requested_path.exists() {
        requested_path
            .canonicalize()
            .map_err(|e| format!("Invalid path: {e}"))?
    } else {
        let parent = requested_path
            .parent()
            .ok_or_else(|| "Invalid path".to_string())?;
        let file_name = requested_path
            .file_name()
            .ok_or_else(|| "Invalid path".to_string())?;
        let parent_canonical = parent
            .canonicalize()
            .map_err(|e| format!("Invalid path: {e}"))?;
        parent_canonical.join(file_name)
    };

    for root in roots {
        let root_path = PathBuf::from(root)
            .canonicalize()
            .map_err(|e| format!("Root not accessible: {e}"))?;
        if canonical.starts_with(&root_path) {
            return Ok(canonical);
        }
    }

    Err("Path is outside allowed Dev Workstation roots".to_string())
}

pub fn list_directory(roots: &[String], requested: &str) -> Result<Vec<FileEntry>, String> {
    if requested.trim().is_empty() {
        return Ok(roots
            .iter()
            .map(|root| FileEntry {
                name: Path::new(root)
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or(root)
                    .to_string(),
                path: root.clone(),
                is_dir: true,
                size_bytes: None,
            })
            .collect());
    }

    let resolved = resolve_allowed_path(roots, requested)?;
    if !resolved.is_dir() {
        return Err("Path is not a directory".to_string());
    }

    let mut entries = Vec::new();
    for entry in std::fs::read_dir(&resolved).map_err(|e| format!("Read dir failed: {e}"))? {
        let entry = entry.map_err(|e| format!("Read entry failed: {e}"))?;
        let metadata = entry
            .metadata()
            .map_err(|e| format!("Metadata failed: {e}"))?;
        let name = entry.file_name().to_string_lossy().to_string();
        if name.starts_with('.') {
            continue;
        }
        entries.push(FileEntry {
            path: entry.path().to_string_lossy().to_string(),
            name,
            is_dir: metadata.is_dir(),
            size_bytes: if metadata.is_file() {
                Some(i64::try_from(metadata.len()).unwrap_or(i64::MAX))
            } else {
                None
            },
        });
    }

    entries.sort_by(|a, b| b.is_dir.cmp(&a.is_dir).then(a.name.cmp(&b.name)));
    Ok(entries)
}

#[allow(dead_code)]
pub fn sanitize_join(base: &Path, child: &str) -> Result<PathBuf, String> {
    let child_path = PathBuf::from(child);
    if child_path.components().any(|c| {
        matches!(
            c,
            Component::ParentDir | Component::RootDir | Component::Prefix(_)
        )
    }) {
        return Err("Invalid child path".to_string());
    }
    Ok(base.join(child_path))
}
