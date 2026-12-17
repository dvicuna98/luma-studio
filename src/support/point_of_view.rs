//! What the launcher's point of view (POV) scene asks of a pack's landscapes and thoughts
//! (`docs/content-packs.md` in LUMA).

/// The size of a landscape's picture and of its map.
pub const WIDTH: u32 = 360;
pub const HEIGHT: u32 = 540;

pub const MAX_LANDSCAPES: u64 = 12;
pub const MAX_THOUGHTS: u64 = 200;

/// The longest a thought may be, counted as the launcher counts it.
pub const MAX_THOUGHT: usize = 80;

/// What a thought may be about and a landscape may suit.
pub const MOODS: [&str; 14] = [
    "longing",
    "bonds",
    "loneliness",
    "courage",
    "selfDoubt",
    "comparison",
    "hurt",
    "weariness",
    "change",
    "purpose",
    "screen",
    "time",
    "adventure",
    "wonder",
];

/// The moods in a comma-separated list, each once and in the launcher's order; None when one is unknown.
pub fn moods(list: &str) -> Option<Vec<&'static str>> {
    let wanted: Vec<&str> = list.split(',').map(str::trim).filter(|mood| !mood.is_empty()).collect();
    if wanted.iter().any(|mood| !MOODS.contains(mood)) {
        return None;
    }

    Some(MOODS.into_iter().filter(|mood| wanted.contains(mood)).collect())
}

/// Whether a thought fits under the scene.
pub fn fits(text: &str) -> bool {
    text.encode_utf16().count() <= MAX_THOUGHT
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn moods_are_listed_once_in_the_launchers_order() {
        assert_eq!(moods("time, longing,time"), Some(vec!["longing", "time"]));
        assert_eq!(moods(""), Some(vec![]));
        assert_eq!(moods("longing,sadness"), None);
    }

    #[test]
    fn a_thought_is_as_long_as_the_launcher_counts_it() {
        assert!(fits(&"ñ".repeat(80)));
        assert!(!fits(&"a".repeat(81)));
        assert!(!fits(&"🌙".repeat(41)));
    }
}
