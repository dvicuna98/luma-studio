//! Names creators give to packs and to their own items.

pub const MAX_LENGTH: usize = 32;

/// Whether a name is made only of letters, digits, spaces, hyphens and underscores.
///
/// Names end up in exported files and, later, inside the launcher, so anything that could be read as
/// markup, a path or code is refused rather than escaped.
pub fn is_safe(name: &str) -> bool {
    let length = name.chars().count();

    (2..=MAX_LENGTH).contains(&length)
        && name.starts_with(|first: char| first.is_ascii_alphanumeric())
        && !name.ends_with(' ')
        && name
            .chars()
            .all(|letter| letter.is_ascii_alphanumeric() || matches!(letter, ' ' | '-' | '_'))
}

#[cfg(test)]
mod tests {
    use super::is_safe;

    #[test]
    fn plain_names_are_safe() {
        assert!(is_safe("Autumn house"));
        assert!(is_safe("oak_tree-2"));
    }

    #[test]
    fn markup_paths_and_code_are_refused() {
        for name in [
            "<script>alert(1)</script>",
            "a\"onload=x",
            "../etc",
            "javascript:x",
            "name;drop",
            "é",
            " a",
            "a",
            "",
        ] {
            assert!(!is_safe(name), "{name:?} should be refused");
        }
    }

    #[test]
    fn long_names_are_refused() {
        assert!(!is_safe(&"a".repeat(33)));
    }
}
