use serde::Serialize;
use specta::Type;
use std::io;
use std::path::{Path, PathBuf};

const MAX_SCAN_DEPTH: u8 = 10;

/// Chránené / nečitateľné priečinky — preskočiť bez chyby.
const SKIP_DIR_NAMES: &[&str] = &["tauri-starter"];

#[derive(Debug, Clone, Copy, Serialize, Type, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ProjectKind {
    Tauri,
    React,
    Node,
    Rust,
    Python,
    Docker,
    Web,
    Folder,
}

#[derive(Debug, Clone, Serialize, Type)]
pub struct DevProject {
    pub name: String,
    pub path: String,
    pub kind: ProjectKind,
    /// Názov kolekcie, napr. "lenovo-projekty-win11/folders"
    pub collection: Option<String>,
}

pub fn list_projects(roots: &[String]) -> Result<Vec<DevProject>, String> {
    let mut projects = Vec::new();

    for root in roots {
        let root_path = PathBuf::from(root);
        if !root_path.is_dir() {
            continue;
        }
        scan_dir(&root_path, 0, None, &mut projects);
    }

    projects.sort_by(|a, b| {
        a.collection
            .cmp(&b.collection)
            .then(a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    projects.dedup_by(|a, b| a.path == b.path);
    Ok(projects)
}

fn is_access_denied(err: &io::Error) -> bool {
    err.kind() == io::ErrorKind::PermissionDenied
}

fn scan_dir(dir: &Path, depth: u8, collection: Option<String>, out: &mut Vec<DevProject>) {
    if depth > MAX_SCAN_DEPTH {
        return;
    }

    let entries = match std::fs::read_dir(dir) {
        Ok(entries) => entries,
        Err(error) if is_access_denied(&error) => {
            log::warn!("Preskakujem neprístupný priečinok: {}", dir.display());
            return;
        }
        Err(error) => {
            log::warn!("Nepodarilo sa čítať {}: {error}", dir.display());
            return;
        }
    };

    let is_folders_archive = dir
        .file_name()
        .and_then(|n| n.to_str())
        .is_some_and(|n| n.eq_ignore_ascii_case("folders"));

    for entry in entries {
        let entry = match entry {
            Ok(entry) => entry,
            Err(error) if is_access_denied(&error) => continue,
            Err(error) => {
                log::warn!("Preskakujem položku v {}: {error}", dir.display());
                continue;
            }
        };

        let path = entry.path();
        if !path.is_dir() {
            continue;
        }

        let name = entry.file_name().to_string_lossy().to_string();
        if should_skip_name(&name) {
            continue;
        }

        if is_folders_archive {
            if !path_is_accessible(&path) {
                log::warn!("Preskakujem neprístupný projekt: {}", path.display());
                continue;
            }
            let child_collection = collection.clone().or_else(|| Some(collection_label(dir)));
            push_project(&name, &path, child_collection, out);
            continue;
        }

        let kind = detect_kind(&path);

        if kind != ProjectKind::Folder {
            push_project(&name, &path, collection.clone(), out);
            continue;
        }

        let next_collection = if name.eq_ignore_ascii_case("folders") {
            Some(collection_label(&path))
        } else {
            collection.clone()
        };

        scan_dir(&path, depth + 1, next_collection, out);
    }
}

fn path_is_accessible(path: &Path) -> bool {
    match std::fs::read_dir(path) {
        Ok(_) => true,
        Err(error) if is_access_denied(&error) => false,
        Err(_) => false,
    }
}

fn collection_label(dir: &Path) -> String {
    let parent = dir
        .parent()
        .and_then(|p| p.file_name())
        .and_then(|n| n.to_str())
        .unwrap_or("projects");
    format!("{parent}/folders")
}

fn push_project(name: &str, path: &Path, collection: Option<String>, out: &mut Vec<DevProject>) {
    let kind = detect_kind(path);
    out.push(DevProject {
        name: name.to_string(),
        path: path.to_string_lossy().to_string(),
        kind,
        collection,
    });
}

fn should_skip_name(name: &str) -> bool {
    if name.starts_with('.') || name.starts_with('_') {
        return true;
    }
    SKIP_DIR_NAMES
        .iter()
        .any(|skip| name.eq_ignore_ascii_case(skip))
}

fn detect_kind(path: &Path) -> ProjectKind {
    if path_file_exists(path.join("src-tauri").join("tauri.conf.json"))
        || path_file_exists(path.join("src-tauri").join("Cargo.toml"))
    {
        return ProjectKind::Tauri;
    }

    if path_file_exists(path.join("docker-compose.yml"))
        || path_file_exists(path.join("docker-compose.yaml"))
        || path_file_exists(path.join("Dockerfile"))
    {
        return ProjectKind::Docker;
    }

    if path_file_exists(path.join("pyproject.toml"))
        || path_file_exists(path.join("requirements.txt"))
    {
        return ProjectKind::Python;
    }

    if path_file_exists(path.join("Cargo.toml")) {
        return ProjectKind::Rust;
    }

    let package_json = path.join("package.json");
    if path_file_exists(&package_json) {
        if let Ok(content) = std::fs::read_to_string(&package_json) {
            let lower = content.to_lowercase();
            if lower.contains("\"react\"") || lower.contains("vite") {
                return ProjectKind::React;
            }
        }
        return ProjectKind::Node;
    }

    if path_file_exists(path.join("vercel.json"))
        || (path_file_exists(path.join("index.html"))
            && path_file_exists(path.join("vite.config.ts")))
    {
        return ProjectKind::Web;
    }

    if path_file_exists(path.join("pnpm-workspace.yaml")) {
        return ProjectKind::Node;
    }

    if path_file_exists(path.join(".git")) {
        return ProjectKind::Folder;
    }

    ProjectKind::Folder
}

fn path_file_exists(path: impl AsRef<Path>) -> bool {
    match std::fs::metadata(path.as_ref()) {
        Ok(_) => true,
        Err(error) if is_access_denied(&error) => false,
        Err(_) => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_lenovo_folders_projects() {
        let roots = vec![r"C:\Users\magic\Desktop\Dev Workstation".to_string()];
        let projects = list_projects(&roots).expect("scan");
        let folders_path = r"lenovo-projekty-win11\folders";
        let from_folders: Vec<_> = projects
            .iter()
            .filter(|p| p.path.contains(folders_path))
            .collect();
        assert!(
            from_folders.len() >= 5,
            "expected projects in folders, got {}: {:?}",
            from_folders.len(),
            from_folders.iter().map(|p| &p.name).collect::<Vec<_>>()
        );
    }

    #[test]
    fn scan_survives_protected_tauri_starter() {
        let roots = vec![r"C:\Dev".to_string()];
        let projects = list_projects(&roots).expect("scan should not fail");
        assert!(!projects.is_empty());
        assert!(
            !projects
                .iter()
                .any(|p| p.name.eq_ignore_ascii_case("tauri-starter")),
            "tauri-starter should be skipped"
        );
    }
}
