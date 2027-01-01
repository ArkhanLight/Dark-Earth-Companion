use std::{
    fs,
    path::{Path, PathBuf},
};
// Original PC resources may be copied from DOS discs with upper-case
// directories and mixed-case filenames. Keep the chosen root verbatim.
// Only resolve relative names from the embedded indexes, never request URLs.
pub fn resolve(root: &Path, relative: &Path) -> Option<PathBuf> {
    use std::path::Component;
    if relative
        .components()
        .any(|c| !matches!(c, Component::Normal(_)))
    {
        return None;
    }
    let exact = root.join(relative);
    if exact.exists() {
        return Some(exact);
    }
    let mut path = root.to_path_buf();
    for name in relative {
        let next = path.join(name);
        path = if next.exists() {
            next
        } else {
            fs::read_dir(&path)
                .ok()?
                .flatten()
                .find(|e| e.file_name().eq_ignore_ascii_case(name))?
                .path()
        };
    }
    Some(path)
}

pub fn game_file(root: &Path, name: impl AsRef<Path>) -> Option<PathBuf> {
    resolve(root, name.as_ref()).filter(|p| p.is_file())
}
