//! The colours of a content pack as the launcher reads them (`docs/content-packs.md` in LUMA): each
//! drawing's colours become places of the island's own palette where they match one, or the pack's
//! own colours, of which there may be no more than `MAX_OWN`.

use std::collections::{BTreeSet, HashMap};

use crate::support::artwork::Artwork;
use crate::support::catalog::Catalog;

pub const MAX_OWN: usize = 48;

/// The first value of the pack's own colours in a drawing.
const OWN_FROM: usize = 0x80;

/// Palette places that keep still; the sky, the clouds, the stars and the window follow the hour.
fn is_still_place(index: usize) -> bool {
    (6..=74).contains(&index) && index != 27
}

/// The colours a pack's drawings use, gathered as they are written.
pub struct ColourBook {
    launcher: HashMap<String, u8>,
    glow: BTreeSet<String>,
    own: Vec<String>,
}

impl ColourBook {
    /// `glow` lists, as `#rrggbb` separated by commas, the colours that stay bright at night.
    pub fn new(glow: &str) -> Self {
        let mut launcher = HashMap::new();
        // The catalog's palette starts at the launcher's place 1: place 0 is transparent.
        for (position, colour) in Catalog::luma().palette().iter().enumerate() {
            let index = position + 1;
            if is_still_place(index) && colour != "#000000" {
                launcher.entry(colour.to_ascii_lowercase()).or_insert(index as u8);
            }
        }

        Self {
            launcher,
            glow: glow_colours(glow),
            own: Vec::new(),
        }
    }

    /// The value a pixel of `colour` takes: a still place of the island's palette, or one of the
    /// pack's own colours. A colour that glows is always the pack's own.
    pub fn value_of(&mut self, colour: &str) -> u8 {
        let colour = colour.to_ascii_lowercase();
        if !self.glow.contains(&colour)
            && let Some(&index) = self.launcher.get(&colour)
        {
            return index;
        }

        let index = match self.own.iter().position(|own| *own == colour) {
            Some(index) => index,
            None => {
                self.own.push(colour);
                self.own.len() - 1
            }
        };
        (OWN_FROM + index.min(MAX_OWN - 1)) as u8
    }

    /// Each frame of `artwork` written for the launcher: two hex digits per pixel.
    pub fn write(&mut self, artwork: &Artwork) -> Vec<String> {
        let values: Vec<u8> = artwork.colours().iter().map(|colour| self.value_of(colour)).collect();

        artwork
            .frames_cells()
            .into_iter()
            .map(|cells| {
                cells
                    .iter()
                    .map(|&cell| if cell == 0 { 0 } else { values[cell as usize - 1] })
                    .map(|value| format!("{value:02x}"))
                    .collect()
            })
            .collect()
    }

    /// The pack's own colours in the order they were first met, each with whether it glows.
    pub fn own(&self) -> Vec<(String, bool)> {
        self.own
            .iter()
            .map(|colour| (colour.clone(), self.glow.contains(colour)))
            .collect()
    }

    /// Whether the drawings use more colours of their own than a pack may bring.
    pub fn overflows(&self) -> bool {
        self.own.len() > MAX_OWN
    }
}

/// The colours of a comma-separated list, lower case.
pub fn glow_colours(list: &str) -> BTreeSet<String> {
    list.split(',')
        .map(|colour| colour.trim().to_ascii_lowercase())
        .filter(|colour| {
            colour.len() == 7 && colour.starts_with('#') && colour[1..].chars().all(|c| c.is_ascii_hexdigit())
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_launcher_colour_keeps_its_place_and_others_become_the_packs_own() {
        let launcher = Catalog::luma().palette()[5].clone();
        let mut book = ColourBook::new("");

        assert_eq!(book.value_of(&launcher), 6);
        assert_eq!(book.value_of("#123456"), 0x80);
        assert_eq!(book.value_of("#ABCDEF"), 0x81);
        assert_eq!(book.value_of("#123456"), 0x80);
        assert_eq!(
            book.own(),
            vec![("#123456".to_string(), false), ("#abcdef".to_string(), false)]
        );
    }

    #[test]
    fn a_colour_that_glows_is_the_packs_own_even_when_the_launcher_has_it() {
        let launcher = Catalog::luma().palette()[5].clone();
        let mut book = ColourBook::new(&format!("{launcher},#ffd27a"));

        assert_eq!(book.value_of(&launcher), 0x80);
        assert_eq!(book.own(), vec![(launcher, true)]);
    }

    #[test]
    fn frames_are_written_with_transparency_kept() {
        let artwork = Artwork::parse(2, 1, 2, "#123456,#abcdef", "00010200").unwrap();
        let mut book = ColourBook::new("");

        assert_eq!(book.write(&artwork), vec!["0080".to_string(), "8100".to_string()]);
    }

    #[test]
    fn more_than_forty_eight_colours_of_its_own_overflow() {
        let mut book = ColourBook::new("");
        for index in 0..=MAX_OWN {
            book.value_of(&format!("#0000{index:02x}"));
        }

        assert!(book.overflows());
    }
}
