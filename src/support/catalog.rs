//! The sprites the LUMA launcher ships with, and the size each one must keep.

use std::sync::OnceLock;

use serde::Deserialize;

use crate::support::artwork::{self, Artwork};

#[derive(Debug, Deserialize)]
pub struct Catalog {
    /// Goes up whenever a launcher release changes the size or the frames of a sprite.
    #[serde(default = "first_version")]
    version: u32,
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
    /// How many frames the launcher shows this sprite in; a redesign draws them all.
    pub frames: u32,
    /// How long the launcher holds each frame, in milliseconds.
    pub holds: Vec<u32>,
    pixels: String,
}

impl Slot {
    pub fn holds(&self) -> String {
        artwork::write_holds(&self.holds)
    }

    /// The launcher's own drawing, a frame at a time, as a pack writes one: two hex digits a pixel.
    pub fn drawings(&self) -> Vec<&str> {
        let frame = (self.width * self.height * 2) as usize;
        (0..self.frames as usize)
            .filter_map(|index| self.pixels.get(index * frame..(index + 1) * frame))
            .collect()
    }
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

    pub fn version(&self) -> u32 {
        self.version
    }

    /// The launcher's palette from its place 1; a drawing's pixel value `n` is colour `n - 1`.
    pub fn palette(&self) -> &[String] {
        &self.palette
    }

    pub fn categories(&self) -> &[Category] {
        &self.categories
    }

    pub fn slots(&self) -> &[Slot] {
        &self.slots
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
        Artwork::parse(
            slot.width,
            slot.height,
            slot.frames,
            &self.palette.join(","),
            &slot.pixels,
        )
        .expect("catalog drawings are valid")
    }
}

fn first_version() -> u32 {
    1
}

#[cfg(test)]
mod tests {
    use super::Catalog;

    #[test]
    fn every_catalog_drawing_is_valid() {
        let catalog = Catalog::luma();

        for slot in &catalog.slots {
            assert!(catalog.has_category(&slot.category), "{} has no category", slot.key);
            assert_eq!(
                catalog.artwork(slot).blank_frame(),
                None,
                "{} has a blank frame",
                slot.key
            );
            assert_eq!(slot.holds.len(), slot.frames as usize, "{} holds", slot.key);
        }
    }

    #[test]
    fn groups_list_their_members() {
        let members: Vec<_> = Catalog::luma().group("tree").map(|slot| slot.key.as_str()).collect();

        assert_eq!(members, ["tree", "treeWithFruit"]);
    }

    #[test]
    fn sprites_that_move_list_their_frames() {
        let campfire = Catalog::luma().slot("campfire").expect("the campfire");

        assert_eq!(campfire.frames, 2);
        assert_eq!(campfire.holds(), "320,320");
        assert_eq!(Catalog::luma().slot("house").map(|slot| slot.frames), Some(1));
    }
}
