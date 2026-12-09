//! Pixel art stored as data: a list of colours and one colour index per cell.

use thiserror::Error;

pub const MAX_SIDE: u32 = 128;
pub const MIN_CUSTOM_SIDE: u32 = 4;
pub const MAX_COLOURS: usize = 255;

/// The value of a cell nothing was painted on.
const TRANSPARENT: u8 = 0;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum ArtworkError {
    #[error("The sprite must be between 1 and {MAX_SIDE} pixels on each side.")]
    Size,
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

/// A validated drawing. Cell values are indexes into `palette`, starting at 1; 0 is transparent.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Artwork {
    width: u32,
    height: u32,
    palette: Vec<String>,
    cells: Vec<u8>,
}

impl Artwork {
    /// Parses a drawing written as a comma-separated palette and two hex digits per cell.
    pub fn parse(width: u32, height: u32, palette: &str, pixels: &str) -> Result<Self, ArtworkError> {
        if !(1..=MAX_SIDE).contains(&width) || !(1..=MAX_SIDE).contains(&height) {
            return Err(ArtworkError::Size);
        }

        let palette = parse_palette(palette)?;
        let cells = parse_cells(pixels)?;

        if cells.len() != (width * height) as usize {
            return Err(ArtworkError::Length);
        }
        if cells.iter().any(|&cell| cell as usize > palette.len()) {
            return Err(ArtworkError::UnknownColour);
        }

        Ok(Self {
            width,
            height,
            palette,
            cells,
        })
    }

    pub fn blank(width: u32, height: u32) -> Self {
        Self {
            width,
            height,
            palette: Vec::new(),
            cells: vec![TRANSPARENT; (width * height) as usize],
        }
    }

    pub fn is_blank(&self) -> bool {
        self.cells.iter().all(|&cell| cell == TRANSPARENT)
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

    pub fn pixels(&self) -> String {
        self.cells.iter().map(|cell| format!("{cell:02x}")).collect()
    }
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
        let artwork = Artwork::parse(2, 1, "#FF0000,#00ff00", "0102").unwrap();

        assert_eq!(artwork.palette(), "#ff0000,#00ff00");
        assert_eq!(artwork.pixels(), "0102");
        assert!(!artwork.is_blank());
    }

    #[test]
    fn a_drawing_with_only_transparent_cells_is_blank() {
        assert!(Artwork::parse(2, 2, "#ff0000", "00000000").unwrap().is_blank());
        assert!(Artwork::blank(3, 3).is_blank());
    }

    #[test]
    fn the_drawing_must_match_the_size() {
        assert_eq!(Artwork::parse(2, 2, "#ff0000", "0101"), Err(ArtworkError::Length));
        assert_eq!(Artwork::parse(0, 2, "", ""), Err(ArtworkError::Size));
        assert_eq!(Artwork::parse(129, 1, "", ""), Err(ArtworkError::Size));
    }

    #[test]
    fn cells_must_point_at_a_colour_of_the_palette() {
        assert_eq!(Artwork::parse(1, 1, "#ff0000", "02"), Err(ArtworkError::UnknownColour));
    }

    #[test]
    fn markup_is_not_a_colour_or_a_pixel() {
        assert_eq!(Artwork::parse(1, 1, "<script>", "01"), Err(ArtworkError::Colour));
        assert_eq!(Artwork::parse(1, 1, "#ff0000", "zz"), Err(ArtworkError::Encoding));
        assert_eq!(Artwork::parse(1, 1, "#ff0000", "é"), Err(ArtworkError::Encoding));
    }
}
