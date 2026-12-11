//! Pixel art stored as data: a list of colours and one colour index per cell, for one frame or a few.

use thiserror::Error;

pub const MAX_SIDE: u32 = 128;
pub const MIN_CUSTOM_SIDE: u32 = 4;
pub const MAX_COLOURS: usize = 255;
pub const MAX_FRAMES: u32 = 8;
/// The most cells the frames of one sprite hold together.
pub const MAX_CELLS: u32 = 65_536;
/// How long a frame of an animation may be held, in milliseconds.
pub const MIN_HOLD: u32 = 40;
pub const MAX_HOLD: u32 = 10_000;
/// How long each frame of a new animation is held until its creator says otherwise.
pub const DEFAULT_HOLD: u32 = 300;

/// The value of a cell nothing was painted on.
const TRANSPARENT: u8 = 0;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum ArtworkError {
    #[error("The sprite must be between 1 and {MAX_SIDE} pixels on each side.")]
    Size,
    #[error("A sprite has between 1 and {MAX_FRAMES} frames.")]
    Frames,
    #[error("The frames of a sprite hold at most {MAX_CELLS} pixels together. Use fewer frames or a smaller sprite.")]
    TooLarge,
    #[error("Each frame is shown for {MIN_HOLD} to {MAX_HOLD} milliseconds.")]
    Holds,
    #[error("A sprite can use at most {MAX_COLOURS} colours.")]
    TooManyColours,
    #[error("Colours must be written as #rrggbb.")]
    Colour,
    #[error("The drawing does not match the sprite's size.")]
    Length,
    #[error("The drawing contains something that is not a pixel.")]
    Encoding,
    #[error("The drawing uses a colour that is not in its palette.")]
    UnknownColour,
}

/// A validated drawing of one or more frames of the same size, one after the other. Cell values are
/// indexes into `palette`, starting at 1; 0 is transparent.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Artwork {
    width: u32,
    height: u32,
    frames: u32,
    palette: Vec<String>,
    cells: Vec<u8>,
}

impl Artwork {
    /// Parses a drawing written as a comma-separated palette and two hex digits per cell.
    pub fn parse(width: u32, height: u32, frames: u32, palette: &str, pixels: &str) -> Result<Self, ArtworkError> {
        if !(1..=MAX_SIDE).contains(&width) || !(1..=MAX_SIDE).contains(&height) {
            return Err(ArtworkError::Size);
        }
        if !(1..=MAX_FRAMES).contains(&frames) {
            return Err(ArtworkError::Frames);
        }
        if width * height * frames > MAX_CELLS {
            return Err(ArtworkError::TooLarge);
        }

        let palette = parse_palette(palette)?;
        let cells = parse_cells(pixels)?;

        if cells.len() != (width * height * frames) as usize {
            return Err(ArtworkError::Length);
        }
        if cells.iter().any(|&cell| cell as usize > palette.len()) {
            return Err(ArtworkError::UnknownColour);
        }

        Ok(Self {
            width,
            height,
            frames,
            palette,
            cells,
        })
    }

    pub fn blank(width: u32, height: u32) -> Self {
        Self {
            width,
            height,
            frames: 1,
            palette: Vec::new(),
            cells: vec![TRANSPARENT; (width * height) as usize],
        }
    }

    pub fn is_blank(&self) -> bool {
        self.cells.iter().all(|&cell| cell == TRANSPARENT)
    }

    /// The first frame nothing was drawn on, counted from 1.
    pub fn blank_frame(&self) -> Option<usize> {
        self.frame_cells()
            .position(|frame| frame.iter().all(|&cell| cell == TRANSPARENT))
            .map(|index| index + 1)
    }

    pub fn frames(&self) -> u32 {
        self.frames
    }

    /// Each frame's cells written as two hex digits per cell.
    pub fn frame_pixels(&self) -> Vec<String> {
        self.frame_cells().map(hex).collect()
    }

    fn frame_cells(&self) -> impl Iterator<Item = &[u8]> {
        self.cells.chunks((self.width * self.height) as usize)
    }

    pub fn width(&self) -> u32 {
        self.width
    }

    pub fn height(&self) -> u32 {
        self.height
    }

    pub fn palette(&self) -> String {
        self.palette.join(",")
    }

    /// The drawing's colours as `#rrggbb`; cell value `n` is colour `n - 1`.
    pub fn colours(&self) -> &[String] {
        &self.palette
    }

    /// Each frame's cells.
    pub fn frames_cells(&self) -> Vec<&[u8]> {
        self.frame_cells().collect()
    }

    pub fn pixels(&self) -> String {
        hex(&self.cells)
    }
}

fn hex(cells: &[u8]) -> String {
    cells.iter().map(|cell| format!("{cell:02x}")).collect()
}

/// Reads how long each of `frames` frames is held: milliseconds separated by commas. A still holds nothing.
pub fn parse_holds(frames: u32, holds: &str) -> Result<Vec<u32>, ArtworkError> {
    if frames <= 1 {
        return Ok(vec![0]);
    }

    let holds: Vec<u32> = holds
        .split(',')
        .map(|hold| hold.trim().parse().map_err(|_| ArtworkError::Holds))
        .collect::<Result<_, _>>()?;

    if holds.len() != frames as usize || holds.iter().any(|hold| !(MIN_HOLD..=MAX_HOLD).contains(hold)) {
        return Err(ArtworkError::Holds);
    }

    Ok(holds)
}

pub fn write_holds(holds: &[u32]) -> String {
    holds.iter().map(u32::to_string).collect::<Vec<_>>().join(",")
}

fn parse_palette(palette: &str) -> Result<Vec<String>, ArtworkError> {
    if palette.is_empty() {
        return Ok(Vec::new());
    }

    let colours: Vec<String> = palette.split(',').map(str::to_ascii_lowercase).collect();

    if colours.len() > MAX_COLOURS {
        return Err(ArtworkError::TooManyColours);
    }
    if !colours.iter().all(|colour| is_colour(colour)) {
        return Err(ArtworkError::Colour);
    }

    Ok(colours)
}

fn is_colour(colour: &str) -> bool {
    colour.len() == 7 && colour.starts_with('#') && colour[1..].bytes().all(|byte| byte.is_ascii_hexdigit())
}

fn parse_cells(pixels: &str) -> Result<Vec<u8>, ArtworkError> {
    if !pixels.is_ascii() || !pixels.len().is_multiple_of(2) {
        return Err(ArtworkError::Encoding);
    }

    pixels
        .as_bytes()
        .chunks(2)
        .map(|pair| {
            let digits = std::str::from_utf8(pair).map_err(|_| ArtworkError::Encoding)?;
            u8::from_str_radix(digits, 16).map_err(|_| ArtworkError::Encoding)
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_drawing_round_trips() {
        let artwork = Artwork::parse(2, 1, 1, "#FF0000,#00ff00", "0102").unwrap();

        assert_eq!(artwork.palette(), "#ff0000,#00ff00");
        assert_eq!(artwork.pixels(), "0102");
        assert!(!artwork.is_blank());
    }

    #[test]
    fn a_drawing_with_only_transparent_cells_is_blank() {
        assert!(Artwork::parse(2, 2, 1, "#ff0000", "00000000").unwrap().is_blank());
        assert!(Artwork::blank(3, 3).is_blank());
    }

    #[test]
    fn the_drawing_must_match_the_size() {
        assert_eq!(Artwork::parse(2, 2, 1, "#ff0000", "0101"), Err(ArtworkError::Length));
        assert_eq!(Artwork::parse(0, 2, 1, "", ""), Err(ArtworkError::Size));
        assert_eq!(Artwork::parse(129, 1, 1, "", ""), Err(ArtworkError::Size));
    }

    #[test]
    fn frames_follow_one_another_in_the_drawing() {
        let artwork = Artwork::parse(2, 1, 2, "#ff0000", "01010000").unwrap();

        assert_eq!(artwork.frames(), 2);
        assert_eq!(artwork.frame_pixels(), ["0101", "0000"]);
        assert_eq!(artwork.blank_frame(), Some(2));
        assert!(!artwork.is_blank());
    }

    #[test]
    fn the_frames_must_all_be_there_and_fit() {
        assert_eq!(Artwork::parse(2, 1, 2, "#ff0000", "0101"), Err(ArtworkError::Length));
        assert_eq!(Artwork::parse(2, 1, 0, "", ""), Err(ArtworkError::Frames));
        assert_eq!(Artwork::parse(2, 1, 9, "", ""), Err(ArtworkError::Frames));
        assert_eq!(Artwork::parse(128, 128, 8, "", ""), Err(ArtworkError::TooLarge));
    }

    #[test]
    fn every_frame_of_an_animation_has_a_hold() {
        assert_eq!(parse_holds(2, "320, 500"), Ok(vec![320, 500]));
        assert_eq!(parse_holds(1, "anything"), Ok(vec![0]));
        assert_eq!(parse_holds(2, "320"), Err(ArtworkError::Holds));
        assert_eq!(parse_holds(2, "320,5"), Err(ArtworkError::Holds));
        assert_eq!(parse_holds(2, "320,soon"), Err(ArtworkError::Holds));
        assert_eq!(write_holds(&[320, 500]), "320,500");
    }

    #[test]
    fn cells_must_point_at_a_colour_of_the_palette() {
        assert_eq!(
            Artwork::parse(1, 1, 1, "#ff0000", "02"),
            Err(ArtworkError::UnknownColour)
        );
    }

    #[test]
    fn markup_is_not_a_colour_or_a_pixel() {
        assert_eq!(Artwork::parse(1, 1, 1, "<script>", "01"), Err(ArtworkError::Colour));
        assert_eq!(Artwork::parse(1, 1, 1, "#ff0000", "zz"), Err(ArtworkError::Encoding));
        assert_eq!(Artwork::parse(1, 1, 1, "#ff0000", "é"), Err(ArtworkError::Encoding));
    }
}
