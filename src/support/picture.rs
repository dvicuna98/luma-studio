//! Pictures a pack carries: kept as base64, read only as far as their size, named by safe paths.

/// The largest picture a pack may carry, as the launcher reads it.
pub const MAX_BYTES: usize = 4 * 1024 * 1024;

/// A plain relative path to a PNG or WebP picture, as the launcher's content pack contract allows.
pub fn is_safe_path(path: &str) -> bool {
    (5..=80).contains(&path.len())
        && !path.starts_with('/')
        && !path.contains("..")
        && path
            .chars()
            .all(|letter| letter.is_ascii_alphanumeric() || matches!(letter, '-' | '_' | '.' | '/'))
        && (path.ends_with(".png") || path.ends_with(".webp"))
}

/// The width and height of a PNG or WebP picture, read from its header; None for anything else.
pub fn size(bytes: &[u8]) -> Option<(u32, u32)> {
    if bytes.len() >= 24 && bytes.starts_with(b"\x89PNG\r\n\x1a\n") && &bytes[12..16] == b"IHDR" {
        let width = u32::from_be_bytes(bytes[16..20].try_into().ok()?);
        let height = u32::from_be_bytes(bytes[20..24].try_into().ok()?);
        return Some((width, height));
    }
    if bytes.len() >= 30 && bytes.starts_with(b"RIFF") && &bytes[8..12] == b"WEBP" {
        return match &bytes[12..16] {
            b"VP8 " => Some((
                u16::from_le_bytes([bytes[26], bytes[27]]) as u32 & 0x3fff,
                u16::from_le_bytes([bytes[28], bytes[29]]) as u32 & 0x3fff,
            )),
            b"VP8L" => {
                let bits = u32::from_le_bytes(bytes[21..25].try_into().ok()?);
                Some(((bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1))
            }
            b"VP8X" => Some((
                1 + (bytes[24] as u32 | (bytes[25] as u32) << 8 | (bytes[26] as u32) << 16),
                1 + (bytes[27] as u32 | (bytes[28] as u32) << 8 | (bytes[29] as u32) << 16),
            )),
            _ => None,
        };
    }
    None
}

/// The type a picture is sent as.
pub fn content_type(bytes: &[u8]) -> Option<&'static str> {
    if bytes.starts_with(b"\x89PNG") {
        Some("image/png")
    } else if bytes.starts_with(b"RIFF") && bytes.get(8..12) == Some(b"WEBP") {
        Some("image/webp")
    } else {
        None
    }
}

const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

pub fn base64_encode(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let triple =
            (chunk[0] as u32) << 16 | (*chunk.get(1).unwrap_or(&0) as u32) << 8 | *chunk.get(2).unwrap_or(&0) as u32;
        for (index, shift) in [18, 12, 6, 0].into_iter().enumerate() {
            if index <= chunk.len() {
                out.push(TABLE[(triple >> shift & 63) as usize] as char);
            } else {
                out.push('=');
            }
        }
    }
    out
}

pub fn base64_decode(text: &str) -> Option<Vec<u8>> {
    let mut out = Vec::with_capacity(text.len() / 4 * 3);
    let mut buffer = 0u32;
    let mut bits = 0;
    for byte in text.bytes() {
        if byte == b'=' {
            break;
        }
        let value = TABLE.iter().position(|&letter| letter == byte)? as u32;
        buffer = buffer << 6 | value;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push((buffer >> bits & 0xff) as u8);
        }
    }
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn paths_stay_inside_the_pack() {
        assert!(is_safe_path("pictures/autumn.webp"));
        assert!(!is_safe_path("../x.png"));
        assert!(!is_safe_path("/x.png"));
        assert!(!is_safe_path("pictures/x.gif"));
        assert!(!is_safe_path("pictures/x y.png"));
    }

    #[test]
    fn a_png_tells_its_size() {
        let mut png = b"\x89PNG\r\n\x1a\n\0\0\0\x0dIHDR".to_vec();
        png.extend_from_slice(&216u32.to_be_bytes());
        png.extend_from_slice(&239u32.to_be_bytes());

        assert_eq!(size(&png), Some((216, 239)));
        assert_eq!(content_type(&png), Some("image/png"));
        assert_eq!(size(b"GIF89a"), None);
    }

    #[test]
    fn base64_goes_there_and_back() {
        for text in [&b""[..], b"f", b"fo", b"foo", b"\x89PNG\r\n\x1a\n"] {
            assert_eq!(base64_decode(&base64_encode(text)).as_deref(), Some(text));
        }
        assert_eq!(base64_encode(b"foo"), "Zm9v");
        assert_eq!(base64_decode("not*base64"), None);
    }
}
