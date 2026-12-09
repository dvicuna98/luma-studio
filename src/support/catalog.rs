//! The sprites the LUMA launcher ships with, and the size each one must keep.

use std::sync::OnceLock;

use serde::Deserialize;

use crate::support::artwork::Artwork;

#[derive(Debug, Deserialize)]
pub struct Catalog {
    palette: Vec<String>,
    categories: Vec<Category>,
    slots: Vec<Slot>,
}

#[derive(Debug, Deserialize)]
pub struct Category {
    pub key: String,
    pub label: String,
}

#[derive(Debug, Deserialize)]
pub struct Slot {
    pub key: String,
    pub label: String,
    pub category: String,
    /// Sprites of one group only make sense together, such as the frames of an animation.
    pub group: Option<String>,
    pub width: u32,
    pub height: u32,
    pixels: String,
}

impl Catalog {
    /// The catalog of the current launcher release.
    pub fn luma() -> &'static Catalog {
        static CATALOG: OnceLock<Catalog> = OnceLock::new();

        CATALOG.get_or_init(|| {
            serde_json::from_str(include_str!("../../resources/catalog/luma.json"))
                .expect("resources/catalog/luma.json is a valid catalog")
        })
    }

    pub fn slot(&self, key: &str) -> Option<&Slot> {
        self.slots.iter().find(|slot| slot.key == key)
    }

    pub fn has_category(&self, key: &str) -> bool {
        self.categories.iter().any(|category| category.key == key)
    }

    pub fn group(&self, group: &str) -> impl Iterator<Item = &Slot> {
        self.slots
            .iter()
            .filter(move |slot| slot.group.as_deref() == Some(group))
    }

    /// The launcher's own drawing for a slot, which a redesign starts from.
    pub fn artwork(&self, slot: &Slot) -> Artwork {
        Artwork::parse(slot.width, slot.height, &self.palette.join(","), &slot.pixels)
            .expect("catalog drawings are valid")
    }
}

#[cfg(test)]
mod tests {
    use super::Catalog;

    #[test]
    fn every_catalog_drawing_is_valid() {
        let catalog = Catalog::luma();

        for slot in &catalog.slots {
            assert!(catalog.has_category(&slot.category), "{} has no category", slot.key);
            assert!(!catalog.artwork(slot).is_blank(), "{} is blank", slot.key);
        }
    }

    #[test]
    fn groups_list_their_members() {
        let frames: Vec<_> = Catalog::luma()
            .group("campfire")
            .map(|slot| slot.key.as_str())
            .collect();

        assert_eq!(frames, ["campfire0", "campfire1"]);
    }
}
