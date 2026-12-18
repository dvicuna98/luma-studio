//! A pack as one `.luma` file: the archive LUMA brings in without an app, as its
//! `docs/content-packs.md` lays down under "A pack as a file".
//!
//! LUMA reads the archive front to back and refuses it whole at the first thing out of place, so the
//! order here is part of the format: `pack.json` first, then `theme.json` if there is one, then the
//! pictures those two name, each once. Nothing else goes in: no folders, no notes, no extra files.
//! Files are stored as they are, with their size and checksum ahead of them, so LUMA can check both
//! as it reads.

use std::collections::BTreeMap;

use super::picture;

pub const PACK: &str = "pack.json";
pub const THEME: &str = "theme.json";

/// The largest `.luma` file LUMA takes.
pub const MAX_BYTES: usize = 32 * 1024 * 1024;
/// The largest side a picture may claim before LUMA will decode it.
pub const MAX_SIDE: u32 = 4096;

/// A path made of plain names only: letters, digits, `_`, `-` and `.`, none starting with a dot.
/// Narrower than what an app's pack may use, since on the phone these become files in LUMA's own storage.
pub fn is_plain_path(path: &str) -> bool {
    picture::is_safe_path(path)
        && path.split('/').all(|name| {
            name.starts_with(|first: char| first.is_ascii_alphanumeric() || matches!(first, '_' | '-'))
                && name
                    .chars()
                    .all(|letter| letter.is_ascii_alphanumeric() || matches!(letter, '_' | '-' | '.'))
        })
}

/// What is wrong with the picture at `path` for a `.luma` file, in words for whoever made the pack.
pub fn picture_problem(path: &str, bytes: &[u8]) -> Option<String> {
    if !is_plain_path(path) {
        return Some(format!(
            "The picture {path} has a name a .luma file cannot carry. Rename it."
        ));
    }
    if bytes.len() > picture::MAX_BYTES {
        return Some(format!("The picture {path} is larger than 4 MB."));
    }
    let kind = picture::content_type(bytes);
    let named = if path.ends_with(".png") {
        "image/png"
    } else {
        "image/webp"
    };
    match picture::size(bytes) {
        Some((width, height))
            if kind == Some(named) && (1..=MAX_SIDE).contains(&width) && (1..=MAX_SIDE).contains(&height) =>
        {
            None
        }
        Some(_) if kind == Some(named) => Some(format!("The picture {path} is larger than {MAX_SIDE} pixels a side.")),
        _ => Some(format!("The picture {path} is not the PNG or WebP its name says.")),
    }
}

/// The archive of a pack: its `pack.json`, its theme if it has one, and its pictures by path.
/// `Err` says why the pack cannot leave as a file.
pub fn archive(pack: &[u8], theme: Option<&[u8]>, pictures: &BTreeMap<String, Vec<u8>>) -> Result<Vec<u8>, String> {
    if let Some(problem) = pictures.iter().find_map(|(path, bytes)| picture_problem(path, bytes)) {
        return Err(problem);
    }
    let mut files: Vec<(&str, &[u8])> = vec![(PACK, pack)];
    if let Some(theme) = theme {
        files.push((THEME, theme));
    }
    files.extend(pictures.iter().map(|(path, bytes)| (path.as_str(), bytes.as_slice())));

    let archive = zip(&files);
    if archive.len() > MAX_BYTES {
        return Err("The pack is larger than the 32 MB a .luma file may be.".to_string());
    }
    Ok(archive)
}

/// A ZIP archive of `files`, each stored uncompressed, in the order given.
fn zip(files: &[(&str, &[u8])]) -> Vec<u8> {
    let mut out = Vec::with_capacity(
        files
            .iter()
            .map(|(name, bytes)| name.len() * 2 + bytes.len() + 80)
            .sum::<usize>()
            + 22,
    );
    let mut index = Vec::new();
    for (name, bytes) in files {
        let offset = out.len() as u32;
        let checksum = crc32(bytes);
        out.extend(LOCAL_SIGNATURE);
        header(&mut out, name, bytes.len() as u32, checksum);
        out.extend(0u16.to_le_bytes()); // no extra field
        out.extend(name.as_bytes());
        out.extend(*bytes);

        index.extend(INDEX_SIGNATURE);
        index.extend(VERSION.to_le_bytes()); // made by
        header(&mut index, name, bytes.len() as u32, checksum);
        index.extend([0u8; 12]); // no extra field, no comment, first disk, no attributes
        index.extend(offset.to_le_bytes());
        index.extend(name.as_bytes());
    }
    let index_offset = out.len() as u32;
    out.extend(&index);
    out.extend(END_SIGNATURE);
    out.extend([0u8; 4]); // one disk
    out.extend((files.len() as u16).to_le_bytes());
    out.extend((files.len() as u16).to_le_bytes());
    out.extend((index.len() as u32).to_le_bytes());
    out.extend(index_offset.to_le_bytes());
    out.extend(0u16.to_le_bytes()); // no comment
    out
}

/// What a file's own header and its line in the index share: how it is kept, its checksum and its size.
fn header(out: &mut Vec<u8>, name: &str, size: u32, checksum: u32) {
    out.extend(VERSION.to_le_bytes()); // needed to read
    out.extend(0u16.to_le_bytes()); // no flags: sizes are given ahead, names are plain ASCII
    out.extend(STORED.to_le_bytes());
    out.extend(0u16.to_le_bytes()); // midnight
    out.extend(FIRST_DAY.to_le_bytes());
    out.extend(checksum.to_le_bytes());
    out.extend(size.to_le_bytes()); // as kept
    out.extend(size.to_le_bytes()); // as it is
    out.extend((name.len() as u16).to_le_bytes());
}

const LOCAL_SIGNATURE: [u8; 4] = *b"PK\x03\x04";
const INDEX_SIGNATURE: [u8; 4] = *b"PK\x01\x02";
const END_SIGNATURE: [u8; 4] = *b"PK\x05\x06";
const VERSION: u16 = 20;
const STORED: u16 = 0;
/// 1 January 1980: the same pack gives the same file, whenever it is taken.
const FIRST_DAY: u16 = 0x0021;

/// The checksum ZIP keeps of every file (CRC-32, as in IEEE 802.3).
pub fn crc32(bytes: &[u8]) -> u32 {
    let mut crc = !0u32;
    for byte in bytes {
        crc ^= *byte as u32;
        for _ in 0..8 {
            crc = if crc & 1 == 1 {
                (crc >> 1) ^ 0xedb8_8320
            } else {
                crc >> 1
            };
        }
    }
    !crc
}

#[cfg(test)]
mod tests {
    use super::*;

    fn png(width: u32, height: u32) -> Vec<u8> {
        let mut bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR".to_vec();
        bytes.extend(width.to_be_bytes());
        bytes.extend(height.to_be_bytes());
        bytes.extend([8, 6, 0, 0, 0, 0, 0, 0, 0]);
        bytes
    }

    #[test]
    fn the_checksum_is_the_one_zip_readers_expect() {
        assert_eq!(crc32(b""), 0);
        assert_eq!(crc32(b"123456789"), 0xcbf4_3926);
    }

    #[test]
    fn plain_paths_are_names_of_letters_digits_and_a_few_marks() {
        for path in [
            "pictures/sea.webp",
            "landscapes/harbour/other-map.png",
            "pictures/Autumn_2.v1.png",
        ] {
            assert!(is_plain_path(path), "{path}");
        }
        for path in [
            "pictures/.png",
            "pictures/.hidden.png",
            "pictures//a.png",
            "./a.png",
            "../a.png",
            "/a.png",
            "a b.png",
            "a.gif",
        ] {
            assert!(!is_plain_path(path), "{path}");
        }
    }

    #[test]
    fn the_pack_comes_first_then_the_theme_then_the_pictures() {
        let pictures = BTreeMap::from([
            ("pictures/sea.png".to_string(), png(8, 8)),
            ("landscapes/a.png".to_string(), png(360, 540)),
        ]);
        let file = archive(b"{}", Some(b"{\"name\":\"Sea\"}"), &pictures).unwrap();

        let names: Vec<usize> = [PACK, THEME, "landscapes/a.png", "pictures/sea.png"]
            .iter()
            .map(|name| {
                file.windows(name.len())
                    .position(|window| window == name.as_bytes())
                    .unwrap()
            })
            .collect();
        assert!(file.starts_with(b"PK\x03\x04"));
        assert!(names.windows(2).all(|pair| pair[0] < pair[1]));
        // The first file's header: stored, with its checksum and its size ahead of its bytes.
        assert_eq!(&file[8..10], &[0, 0]);
        assert_eq!(&file[14..18], &crc32(b"{}").to_le_bytes());
        assert_eq!(&file[18..22], &2u32.to_le_bytes());
        assert_eq!(&file[30..41], b"pack.json{}");
        assert!(file[file.len() - 22..].starts_with(b"PK\x05\x06"));
        assert_eq!(&file[file.len() - 12..file.len() - 10], &4u16.to_le_bytes());
    }

    #[test]
    fn a_picture_luma_would_refuse_keeps_the_pack_from_leaving() {
        let with = |path: &str, bytes: Vec<u8>| archive(b"{}", None, &BTreeMap::from([(path.to_string(), bytes)]));
        assert!(with("pictures/.png", png(8, 8)).unwrap_err().contains("name"));
        assert!(with("pictures/a.png", png(5000, 8)).unwrap_err().contains("4096"));
        assert!(
            with("pictures/a.webp", png(8, 8))
                .unwrap_err()
                .contains("not the PNG or WebP")
        );
        assert!(
            with("pictures/a.png", b"#!/bin/sh".to_vec())
                .unwrap_err()
                .contains("not the PNG or WebP")
        );
        assert!(with("pictures/a.png", png(8, 8)).is_ok());
    }
}
