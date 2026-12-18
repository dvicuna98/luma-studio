//! Tells whoever made a pack outside the studio what LUMA would say to it: a `.luma` file, or a
//! `pack.json` alone.
//!
//! A `.luma` file is read as LUMA reads it (`LumaFile` in the launcher): front to back, as hostile
//! until it has proved otherwise, and refused whole at the first thing out of place. Here it is
//! only ever read. Nothing of it is kept, written or run, and what is sent back is words and
//! numbers about it, never its own bytes.

use std::collections::BTreeSet;

use serde::Serialize;

use super::pack_reader::{self, Picture, Reading, Role};
use super::picture_claim;
use super::zip_stream::{Archive, Fault as ZipFault};
use crate::support::point_of_view;

pub const PACK: &str = "pack.json";
pub const THEME: &str = "theme.json";

/// The file itself, as it travels.
pub const MAX_FILE_BYTES: usize = 32 * 1024 * 1024;
/// Everything in it, unpacked: a small file that unfolds into far more is refused.
pub const MAX_UNPACKED_BYTES: usize = 48 * 1024 * 1024;
pub const MAX_PACK_BYTES: usize = 8 * 1024 * 1024;
pub const MAX_THEME_BYTES: usize = 64 * 1024;
pub const MAX_PICTURE_BYTES: usize = 4 * 1024 * 1024;
/// More files than the largest pack the contract allows could name.
pub const MAX_FILES: usize = 160;

pub const BACKDROP_WIDTH: (u32, u32) = (160, 320);
pub const BACKDROP_HEIGHT: (u32, u32) = (100, 400);

/// Which of LUMA's four reasons a file is refused for.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Fault {
    /// It is not a `.luma` file, or it is damaged.
    NotAPackFile,
    /// It, or something in it, is larger than a pack may be.
    TooLarge,
    /// Its `pack.json` breaks the format.
    PackRefused,
    /// It holds something a pack may not hold, or lacks something it names.
    NotAllowed,
}

#[derive(Debug, Serialize)]
pub struct Refusal {
    pub fault: Fault,
    pub reason: String,
}

/// A file found in a `.luma` archive, in the order it lies there.
#[derive(Debug, Serialize)]
pub struct Found {
    pub name: String,
    pub bytes: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<u32>,
}

#[derive(Debug, Serialize)]
pub struct Report {
    /// What was sent in: `luma-file` or `pack.json`.
    pub read_as: &'static str,
    /// Whether LUMA would take it. For a `pack.json` alone its pictures are not part of the answer.
    pub accepted: bool,
    /// Why LUMA refuses it whole: the first thing out of place, as on a phone.
    pub refusal: Option<Refusal>,
    /// What LUMA would take but skip, cut or show wrong.
    pub warnings: Vec<String>,
    /// The pack as far as it was read.
    pub pack: Option<Reading>,
    /// The files of a `.luma` archive that were read before it was accepted or refused.
    pub files: Vec<Found>,
}

/// Checks what was sent in, whichever of the two it is: an archive starts with `PK`, a `pack.json` does not.
pub fn check(bytes: &[u8]) -> Report {
    if bytes.starts_with(b"PK") || bytes.len() > MAX_PACK_BYTES {
        return check_file(bytes);
    }
    match std::str::from_utf8(bytes) {
        Ok(text) if text.trim_start().starts_with('{') => check_pack(text),
        _ => check_file(bytes),
    }
}

/// Checks a `pack.json` alone, as far as LUMA's reader goes: the pictures it names are listed, not looked at.
pub fn check_pack(text: &str) -> Report {
    if text.len() > MAX_PACK_BYTES {
        return refused("pack.json", Fault::TooLarge, "pack.json is larger than 8 MB.");
    }
    match pack_reader::read(text) {
        Ok(mut reading) => {
            let mut warnings = std::mem::take(&mut reading.notes);
            warnings.extend(path_warnings(&reading.pictures));
            Report {
                read_as: "pack.json",
                accepted: true,
                refusal: None,
                warnings,
                pack: Some(reading),
                files: Vec::new(),
            }
        }
        Err(reason) => refused("pack.json", Fault::PackRefused, &reason),
    }
}

/// Checks a `.luma` file, all of it.
pub fn check_file(bytes: &[u8]) -> Report {
    let mut report = Report {
        read_as: "luma-file",
        accepted: false,
        refusal: None,
        warnings: Vec::new(),
        pack: None,
        files: Vec::new(),
    };
    match open(bytes, &mut report) {
        Ok(()) => report.accepted = true,
        Err(refusal) => report.refusal = Some(refusal),
    }
    report
}

fn open(bytes: &[u8], report: &mut Report) -> Result<(), Refusal> {
    if bytes.len() > MAX_FILE_BYTES {
        return Err(refuse(Fault::TooLarge, "The file is larger than 32 MB."));
    }
    let mut archive = Archive::new(bytes);
    let first = next(&mut archive)?.ok_or_else(|| {
        refuse(
            Fault::NotAPackFile,
            "It is not a .luma file: a .luma file is a ZIP archive.",
        )
    })?;
    if first != PACK {
        return Err(refuse(
            Fault::NotAPackFile,
            &format!(
                "It does not start with {PACK}: its first file is \"{}\".",
                shown(&first)
            ),
        ));
    }
    let pack = read(&mut archive, MAX_PACK_BYTES, "pack.json is larger than 8 MB.")?;
    report.files.push(found(PACK, &pack));
    let mut reading =
        pack_reader::read(&String::from_utf8_lossy(&pack)).map_err(|reason| refuse(Fault::PackRefused, &reason))?;
    report.warnings = std::mem::take(&mut reading.notes);
    let pictures = reading.pictures.clone();
    report.pack = Some(reading);

    let needed: BTreeSet<&str> = pictures.iter().map(|picture| picture.path.as_str()).collect();
    if let Some(odd) = needed.iter().find(|path| !pack_reader::is_plain_path(path)) {
        return Err(refuse(
            Fault::NotAllowed,
            &format!(
                "The picture \"{}\" has a name a file may not have: use only letters, digits, _, - and . in each name, none starting with a dot.",
                shown(odd)
            ),
        ));
    }
    let mut allowed: BTreeSet<String> = needed.iter().map(|path| path.to_string()).collect();
    let mut seen = BTreeSet::new();
    let mut unpacked = pack.len();
    let mut files = 1;

    while let Some(name) = next(&mut archive)? {
        files += 1;
        if files > MAX_FILES {
            return Err(refuse(Fault::NotAllowed, "It holds more than 160 files."));
        }
        // Two names that differ only in their capitals would be one file on some phones.
        if name == PACK || !seen.insert(name.to_lowercase()) {
            return Err(refuse(
                Fault::NotAllowed,
                &format!("It holds the file \"{}\" twice.", shown(&name)),
            ));
        }
        let bytes = if name == THEME {
            // The theme comes before the pictures, so that those it names are known when they come.
            if seen.len() > 1 {
                return Err(refuse(
                    Fault::NotAllowed,
                    "theme.json does not come right after pack.json.",
                ));
            }
            let theme = read(&mut archive, MAX_THEME_BYTES, "theme.json is larger than 64 KB.")?;
            let named = pack_reader::theme_pictures(&String::from_utf8_lossy(&theme))
                .ok_or_else(|| refuse(Fault::NotAllowed, "theme.json is not valid JSON."))?;
            allowed.extend(named.into_iter().filter(|path| pack_reader::is_plain_path(path)));
            report.files.push(found(THEME, &theme));
            theme
        } else if allowed.contains(&name) {
            let picture = read(
                &mut archive,
                MAX_PICTURE_BYTES,
                &format!("The picture {name} is larger than 4 MB."),
            )?;
            if !picture_claim::fits(&name, &picture) {
                return Err(refuse(
                    Fault::NotAllowed,
                    &format!(
                        "{name} is not a picture LUMA shows: it must be the PNG or WebP its name says, at most 4096 pixels a side."
                    ),
                ));
            }
            report.files.push(found(&name, &picture));
            picture
        } else {
            return Err(refuse(
                Fault::NotAllowed,
                &format!(
                    "It holds \"{}\", a file the pack does not name. A .luma file carries pack.json, theme.json and the pictures they name, and nothing else.",
                    shown(&name)
                ),
            ));
        };
        unpacked += bytes.len();
        if unpacked > MAX_UNPACKED_BYTES {
            return Err(refuse(Fault::TooLarge, "It unfolds into more than 48 MB."));
        }
    }
    if let Some(missing) = needed.iter().find(|path| !seen.contains(&path.to_lowercase())) {
        return Err(refuse(
            Fault::NotAllowed,
            &format!("It lacks the picture {missing}, which the pack names."),
        ));
    }

    report.warnings.extend(size_warnings(&pictures, &report.files));
    Ok(())
}

/// The next file's name; an archive that cannot be read is no `.luma` file.
fn next(archive: &mut Archive) -> Result<Option<String>, Refusal> {
    archive.next_file().map_err(|_| damaged())
}

fn read(archive: &mut Archive, max: usize, too_large: &str) -> Result<Vec<u8>, Refusal> {
    archive.read(max).map_err(|fault| match fault {
        ZipFault::TooLarge => refuse(Fault::TooLarge, too_large),
        ZipFault::Damaged => damaged(),
    })
}

fn damaged() -> Refusal {
    refuse(Fault::NotAPackFile, "It is not a .luma file, or it is damaged.")
}

fn refuse(fault: Fault, reason: &str) -> Refusal {
    Refusal {
        fault,
        reason: reason.to_string(),
    }
}

fn refused(read_as: &'static str, fault: Fault, reason: &str) -> Report {
    Report {
        read_as,
        accepted: false,
        refusal: Some(refuse(fault, reason)),
        warnings: Vec::new(),
        pack: None,
        files: Vec::new(),
    }
}

fn found(name: &str, bytes: &[u8]) -> Found {
    let claim = picture_claim::read(bytes);
    Found {
        name: name.to_string(),
        bytes: bytes.len(),
        width: claim.map(|claim| claim.width),
        height: claim.map(|claim| claim.height),
    }
}

/// A name from the archive, safe to say back: cut short, with anything but plain text shown as `?`.
fn shown(name: &str) -> String {
    name.chars()
        .take(60)
        .map(|letter| {
            if letter.is_control() || matches!(letter, '<' | '>') {
                '?'
            } else {
                letter
            }
        })
        .collect()
}

/// Pictures a `pack.json` names by paths a `.luma` file may not carry.
fn path_warnings(pictures: &[Picture]) -> Vec<String> {
    let odd: BTreeSet<&str> = pictures
        .iter()
        .map(|picture| picture.path.as_str())
        .filter(|path| !pack_reader::is_plain_path(path))
        .collect();
    odd.into_iter()
        .map(|path| {
            format!(
                "A .luma file cannot carry \"{}\": use only letters, digits, _, - and . in each name, none starting with a dot.",
                shown(path)
            )
        })
        .collect()
}

/// Pictures of a file LUMA takes that are not the size their place in the pack asks for.
fn size_warnings(pictures: &[Picture], files: &[Found]) -> Vec<String> {
    let mut warnings = Vec::new();
    for picture in pictures {
        let Some((width, height)) = files
            .iter()
            .find(|file| file.name == picture.path)
            .and_then(|file| Some((file.width?, file.height?)))
        else {
            continue;
        };
        let (path, of) = (&picture.path, &picture.of);
        match picture.role {
            Role::Landscape | Role::Map if (width, height) != (point_of_view::WIDTH, point_of_view::HEIGHT) => {
                warnings.push(format!(
                    "{path} is {width} by {height} pixels: a landscape's picture and its map are exactly {} by {} (landscape \"{of}\").",
                    point_of_view::WIDTH,
                    point_of_view::HEIGHT
                ));
            }
            Role::Backdrop => {
                let png = path.to_ascii_lowercase().ends_with(".png");
                let fits = (BACKDROP_WIDTH.0..=BACKDROP_WIDTH.1).contains(&width)
                    && (BACKDROP_HEIGHT.0..=BACKDROP_HEIGHT.1).contains(&height);
                if !png || !fits {
                    warnings.push(format!(
                        "{path} is {width} by {height} pixels: a scene's backdrop is a PNG, {} to {} wide and {} to {} tall (scene \"{of}\").",
                        BACKDROP_WIDTH.0, BACKDROP_WIDTH.1, BACKDROP_HEIGHT.0, BACKDROP_HEIGHT.1
                    ));
                }
            }
            _ => {}
        }
    }
    warnings
}

#[cfg(test)]
pub mod tests {
    use std::collections::BTreeMap;

    use serde_json::json;

    use super::*;
    use crate::machines::pack_reader::tests::whole_pack;
    use crate::machines::picture_claim::tests::{png_of, webp_of};
    use crate::support::luma_file;

    fn pictures() -> BTreeMap<String, Vec<u8>> {
        BTreeMap::from([
            ("landscapes/harbour-map.png".to_string(), png_of(360, 540)),
            ("landscapes/harbour.png".to_string(), png_of(360, 540)),
            ("pictures/autumn.webp".to_string(), webp_of(1080, 2400)),
            ("pictures/cabin.png".to_string(), png_of(216, 127)),
        ])
    }

    /// A `.luma` file as the studio writes it, holding the whole pack and its four pictures.
    pub fn whole_file() -> Vec<u8> {
        luma_file::archive(whole_pack().to_string().as_bytes(), None, &pictures()).unwrap()
    }

    fn file_of(pack: &serde_json::Value, theme: Option<&str>, pictures: &BTreeMap<String, Vec<u8>>) -> Vec<u8> {
        luma_file::archive(pack.to_string().as_bytes(), theme.map(str::as_bytes), pictures).unwrap()
    }

    /// An archive of these files in this order, whatever they are.
    fn archive_of(files: &[(&str, &[u8])]) -> Vec<u8> {
        let mut out = Vec::new();
        for (name, bytes) in files {
            out.extend(b"PK\x03\x04");
            out.extend([20, 0, 0, 0, 0, 0, 0, 0, 0x21, 0]);
            out.extend(luma_file::crc32(bytes).to_le_bytes());
            out.extend((bytes.len() as u32).to_le_bytes());
            out.extend((bytes.len() as u32).to_le_bytes());
            out.extend((name.len() as u16).to_le_bytes());
            out.extend(0u16.to_le_bytes());
            out.extend(name.as_bytes());
            out.extend(*bytes);
        }
        out.extend(b"PK\x05\x06");
        out.extend([0u8; 18]);
        out
    }

    fn fault_of(bytes: &[u8]) -> (Fault, String) {
        let report = check_file(bytes);
        assert!(!report.accepted);
        let refusal = report.refusal.expect("the file is refused");
        (refusal.fault, refusal.reason)
    }

    #[test]
    fn what_the_studio_writes_is_accepted_whole() {
        let report = check(&whole_file());

        assert_eq!(report.read_as, "luma-file");
        assert!(report.accepted, "{:?}", report.refusal);
        assert_eq!(report.warnings, Vec::<String>::new());
        assert_eq!(report.pack.unwrap().id, "autumn-fair");
        let names: Vec<&str> = report.files.iter().map(|file| file.name.as_str()).collect();
        assert_eq!(
            names,
            vec![
                "pack.json",
                "landscapes/harbour-map.png",
                "landscapes/harbour.png",
                "pictures/autumn.webp",
                "pictures/cabin.png"
            ]
        );
        assert_eq!((report.files[1].width, report.files[1].height), (Some(360), Some(540)));
    }

    #[test]
    fn a_pack_json_alone_is_read_and_its_pictures_listed() {
        let report = check(whole_pack().to_string().as_bytes());

        assert_eq!(report.read_as, "pack.json");
        assert!(report.accepted);
        assert_eq!(report.pack.unwrap().pictures.len(), 4);
        assert!(report.files.is_empty());

        let mut broken = whole_pack();
        broken["version"] = json!(9);
        let report = check(broken.to_string().as_bytes());
        assert!(!report.accepted);
        assert_eq!(report.refusal.unwrap().fault, Fault::PackRefused);
    }

    #[test]
    fn what_is_no_archive_is_not_a_pack_file() {
        assert_eq!(fault_of(b"").0, Fault::NotAPackFile);
        assert_eq!(fault_of(b"MZ\x90\0 a program, not a pack").0, Fault::NotAPackFile);
        assert_eq!(fault_of(&whole_file()[..200]).0, Fault::NotAPackFile);
        let (fault, reason) = fault_of(&archive_of(&[("readme.txt", b"hello"), ("pack.json", b"{}")]));
        assert_eq!(fault, Fault::NotAPackFile);
        assert!(reason.contains("does not start with pack.json"));
    }

    #[test]
    fn a_broken_pack_json_refuses_the_file_with_its_reason() {
        let (fault, reason) = fault_of(&archive_of(&[("pack.json", b"{\"format\":\"zip\"}")]));

        assert_eq!(fault, Fault::PackRefused);
        assert!(reason.contains("not a LUMA content pack"));
    }

    #[test]
    fn nothing_the_pack_does_not_name_may_ride_along() {
        let pack = whole_pack().to_string();
        let pack = pack.as_bytes();
        let png = png_of(360, 540);

        for stowaway in [
            "run.sh",
            "classes.dex",
            "lib/arm64/libx.so",
            "pictures/extra.png",
            "../../escape.png",
            "pictures/",
            "",
        ] {
            let (fault, reason) = fault_of(&archive_of(&[("pack.json", pack), (stowaway, &png)]));
            assert_eq!(fault, Fault::NotAllowed, "{stowaway}");
            assert!(reason.contains("does not name"), "{stowaway}: {reason}");
        }
        let (fault, reason) = fault_of(&archive_of(&[("pack.json", pack), ("pack.json", pack)]));
        assert_eq!(fault, Fault::NotAllowed);
        assert!(reason.contains("twice"));
        let twice = archive_of(&[
            ("pack.json", pack),
            ("landscapes/harbour.png", &png),
            ("Landscapes/Harbour.png", &png),
        ]);
        assert!(fault_of(&twice).1.contains("twice"));
    }

    #[test]
    fn a_picture_must_be_what_its_name_says_and_all_must_be_there() {
        let mut wrong = pictures();
        wrong.insert("landscapes/harbour.png".to_string(), webp_of(360, 540));
        let pack = whole_pack().to_string();
        let files: Vec<(&str, &[u8])> = std::iter::once(("pack.json", pack.as_bytes()))
            .chain(wrong.iter().map(|(name, bytes)| (name.as_str(), bytes.as_slice())))
            .collect();
        let (fault, reason) = fault_of(&archive_of(&files));
        assert_eq!(fault, Fault::NotAllowed);
        assert!(reason.contains("not a picture LUMA shows"));

        let huge = png_of(60000, 60000);
        let files = [
            ("pack.json", pack.as_bytes()),
            ("landscapes/harbour-map.png", &huge[..]),
        ];
        assert!(fault_of(&archive_of(&files)).1.contains("not a picture LUMA shows"));

        let mut fewer = pictures();
        fewer.remove("pictures/cabin.png");
        let (fault, reason) = fault_of(&file_of(&whole_pack(), None, &fewer));
        assert_eq!(fault, Fault::NotAllowed);
        assert!(reason.contains("lacks the picture pictures/cabin.png"));
    }

    #[test]
    fn a_theme_comes_second_and_brings_its_own_pictures() {
        let mut with_theme = pictures();
        with_theme.insert("pictures/day.webp".to_string(), webp_of(1080, 2400));
        let theme = r#"{ "wallpaper": "pictures/day.webp" }"#;
        let report = check_file(&file_of(&whole_pack(), Some(theme), &with_theme));
        assert!(report.accepted, "{:?}", report.refusal);
        assert_eq!(report.files[1].name, "theme.json");

        // Without the theme nothing names that picture.
        assert_eq!(
            fault_of(&file_of(&whole_pack(), None, &with_theme)).0,
            Fault::NotAllowed
        );

        let pack = whole_pack().to_string();
        let png = png_of(360, 540);
        let late = archive_of(&[
            ("pack.json", pack.as_bytes()),
            ("landscapes/harbour.png", &png),
            ("theme.json", b"{}"),
        ]);
        assert!(fault_of(&late).1.contains("right after pack.json"));
        let broken = archive_of(&[("pack.json", pack.as_bytes()), ("theme.json", b"<theme/>")]);
        assert!(fault_of(&broken).1.contains("not valid JSON"));
    }

    #[test]
    fn sizes_are_counted_not_believed() {
        let pack = whole_pack().to_string();
        let mut large = png_of(360, 540);
        large.resize(MAX_PICTURE_BYTES + 1, 0);
        let files = [("pack.json", pack.as_bytes()), ("landscapes/harbour.png", &large[..])];
        let (fault, reason) = fault_of(&archive_of(&files));
        assert_eq!(fault, Fault::TooLarge);
        assert!(reason.contains("larger than 4 MB"));

        let big_theme = vec![b' '; MAX_THEME_BYTES + 1];
        let files = [("pack.json", pack.as_bytes()), ("theme.json", &big_theme[..])];
        assert_eq!(fault_of(&archive_of(&files)).0, Fault::TooLarge);
        assert_eq!(fault_of(&vec![b'P'; MAX_FILE_BYTES + 1]).0, Fault::TooLarge);
    }

    #[test]
    fn a_path_a_file_may_not_carry_refuses_it() {
        let mut pack = whole_pack();
        pack["looks"][0]["wallpaper"] = json!("my pictures/autumn.webp");
        let (fault, reason) = fault_of(&archive_of(&[("pack.json", pack.to_string().as_bytes())]));
        assert_eq!(fault, Fault::NotAllowed);
        assert!(reason.contains("a name a file may not have"));

        // The same pack.json alone is read, with a word about that path.
        let report = check_pack(&pack.to_string());
        assert!(report.accepted);
        assert!(report.warnings.iter().any(|warning| warning.contains("cannot carry")));
    }

    #[test]
    fn pictures_of_the_wrong_size_for_their_place_are_warned_about() {
        let mut odd = pictures();
        odd.insert("landscapes/harbour.png".to_string(), png_of(400, 300));
        odd.insert("pictures/cabin.png".to_string(), png_of(64, 64));
        let report = check_file(&file_of(&whole_pack(), None, &odd));

        assert!(report.accepted);
        assert!(
            report
                .warnings
                .iter()
                .any(|warning| warning.contains("exactly 360 by 540"))
        );
        assert!(
            report
                .warnings
                .iter()
                .any(|warning| warning.contains("160 to 320 wide"))
        );
    }
}
