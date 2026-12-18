//! What a picture says about itself in its first bytes, read the way LUMA reads it before a single
//! pixel is decoded: a tiny file that claims an enormous canvas is turned away by its header alone.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Kind {
    Png,
    Webp,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Claim {
    pub kind: Kind,
    pub width: u32,
    pub height: u32,
}

/// The largest side a pack's picture may have.
pub const MAX_SIDE: u32 = 4096;

const PNG_SIGNATURE: &[u8] = b"\x89PNG\r\n\x1a\n";
const PNG_HEADER_LENGTH: i32 = 13;
const PNG_HEADER_BYTES: usize = 33;
const WEBP_HEADER_BYTES: usize = 30;
const VP8L_HEADER_BYTES: usize = 25;

/// What `bytes` claim to be, or `None` when they are neither a PNG nor a WebP file.
pub fn read(bytes: &[u8]) -> Option<Claim> {
    png(bytes).or_else(|| webp(bytes))
}

/// Whether `bytes` are a picture of the kind `path` names, no larger than [`MAX_SIDE`] a side.
pub fn fits(path: &str, bytes: &[u8]) -> bool {
    let named = if path.to_ascii_lowercase().ends_with(".png") {
        Kind::Png
    } else {
        Kind::Webp
    };
    read(bytes).is_some_and(|claim| claim.kind == named && claim.width <= MAX_SIDE && claim.height <= MAX_SIDE)
}

/// A PNG starts with its signature and a header chunk that holds the size.
fn png(bytes: &[u8]) -> Option<Claim> {
    if bytes.len() < PNG_HEADER_BYTES || !bytes.starts_with(PNG_SIGNATURE) {
        return None;
    }
    if int(bytes, 8) != PNG_HEADER_LENGTH || &bytes[12..16] != b"IHDR" {
        return None;
    }
    claim(Kind::Png, int(bytes, 16), int(bytes, 20))
}

/// A WebP file is a RIFF container whose first chunk says which of its three layouts follows.
fn webp(bytes: &[u8]) -> Option<Claim> {
    if bytes.len() < VP8L_HEADER_BYTES || !bytes.starts_with(b"RIFF") || &bytes[8..12] != b"WEBP" {
        return None;
    }
    let long = bytes.len() >= WEBP_HEADER_BYTES;
    match &bytes[12..16] {
        // Lossy: a frame tag, the start code, then 14 bits of width and of height.
        b"VP8 " if long && bytes[23..26] == [0x9d, 0x01, 0x2a] => {
            claim(Kind::Webp, short(bytes, 26) & 0x3fff, short(bytes, 28) & 0x3fff)
        }
        // Lossless: one signature byte, then 14 bits of width and of height, each less one.
        b"VP8L" if bytes[20] == 0x2f => {
            let bits = short(bytes, 21) | (short(bytes, 23) << 16);
            claim(Kind::Webp, (bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1)
        }
        // Extended: the canvas, 24 bits of width and of height, each less one.
        b"VP8X" if long => claim(Kind::Webp, triple(bytes, 24) + 1, triple(bytes, 27) + 1),
        _ => None,
    }
}

fn claim(kind: Kind, width: i32, height: i32) -> Option<Claim> {
    (width > 0 && height > 0).then_some(Claim {
        kind,
        width: width as u32,
        height: height as u32,
    })
}

/// Four bytes, the largest first, as PNG writes its numbers.
fn int(bytes: &[u8], at: usize) -> i32 {
    i32::from_be_bytes([bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]])
}

/// Two bytes, the smallest first, as WebP writes its numbers.
fn short(bytes: &[u8], at: usize) -> i32 {
    i32::from(bytes[at]) | (i32::from(bytes[at + 1]) << 8)
}

fn triple(bytes: &[u8], at: usize) -> i32 {
    short(bytes, at) | (i32::from(bytes[at + 2]) << 16)
}

#[cfg(test)]
pub mod tests {
    use super::*;

    /// The first bytes of a PNG of this size; enough for its header to be read.
    pub fn png_of(width: u32, height: u32) -> Vec<u8> {
        let mut bytes = PNG_SIGNATURE.to_vec();
        bytes.extend(13u32.to_be_bytes());
        bytes.extend(b"IHDR");
        bytes.extend(width.to_be_bytes());
        bytes.extend(height.to_be_bytes());
        bytes.extend([8, 6, 0, 0, 0, 0, 0, 0, 0]);
        bytes
    }

    /// The first bytes of a lossless WebP of this size.
    pub fn webp_of(width: u32, height: u32) -> Vec<u8> {
        let bits = (width - 1) | ((height - 1) << 14);
        let mut bytes = b"RIFF\0\0\0\0WEBPVP8L\0\0\0\0\x2f".to_vec();
        bytes.extend(bits.to_le_bytes());
        bytes.extend([0u8; 8]);
        bytes
    }

    #[test]
    fn a_picture_says_its_kind_and_size() {
        assert_eq!(
            read(&png_of(360, 540)),
            Some(Claim {
                kind: Kind::Png,
                width: 360,
                height: 540
            })
        );
        assert_eq!(
            read(&webp_of(1080, 2400)),
            Some(Claim {
                kind: Kind::Webp,
                width: 1080,
                height: 2400
            })
        );
        assert_eq!(read(b"GIF89a, which a pack may not carry, however long it is"), None);
    }

    #[test]
    fn it_fits_only_under_the_name_of_its_kind_and_within_the_largest_side() {
        assert!(fits("pictures/a.png", &png_of(4096, 4096)));
        assert!(fits("pictures/a.PNG", &png_of(10, 10)));
        assert!(!fits("pictures/a.webp", &png_of(10, 10)));
        assert!(!fits("pictures/a.png", &webp_of(10, 10)));
        assert!(!fits("pictures/a.png", &png_of(4097, 10)));
        assert!(!fits("pictures/a.png", &png_of(0, 10)));
        assert!(!fits("pictures/a.png", &png_of(u32::MAX, 10)));
    }
}
