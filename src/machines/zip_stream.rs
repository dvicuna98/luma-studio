//! A ZIP archive read front to back, one file after the other, the way LUMA reads a `.luma` file.
//!
//! The index at the end of the archive is never read: what is checked is what lies in the file, in
//! the order it lies there. Sizes are counted while reading and cut off at the limit the caller
//! gives, whatever the archive says about itself, so a small file cannot unfold into a huge one.
//! Nothing is written anywhere and nothing in the archive is run.

use miniz_oxide::inflate::TINFLStatus;
use miniz_oxide::inflate::core::inflate_flags::TINFL_FLAG_USING_NON_WRAPPING_OUTPUT_BUF;
use miniz_oxide::inflate::core::{DecompressorOxide, decompress};

use crate::support::luma_file::crc32;

/// Why reading stopped.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Fault {
    /// Not an archive, cut short, or its sizes and checksums do not hold.
    Damaged,
    /// A file in it holds more than it may.
    TooLarge,
}

pub struct Archive<'a> {
    bytes: &'a [u8],
    at: usize,
    open: Option<Entry>,
}

/// What a file's own header says ahead of it.
struct Entry {
    deflated: bool,
    /// Its checksum and sizes follow the file instead of standing ahead of it.
    described: bool,
    checksum: u32,
    packed: usize,
    size: usize,
}

const LOCAL_SIGNATURE: &[u8] = b"PK\x03\x04";
const DESCRIPTOR_SIGNATURE: &[u8] = b"PK\x07\x08";
const HEADER_BYTES: usize = 30;
const ENCRYPTED: u16 = 1;
const DESCRIBED: u16 = 1 << 3;
const STORED: u16 = 0;
const DEFLATED: u16 = 8;

impl<'a> Archive<'a> {
    pub fn new(bytes: &'a [u8]) -> Self {
        Self {
            bytes,
            at: 0,
            open: None,
        }
    }

    /// The name of the next file, or `None` after the last. Its bytes come from [`read`](Self::read),
    /// which must be called before the file after it is asked for.
    pub fn next_file(&mut self) -> Result<Option<String>, Fault> {
        if self.open.is_some() {
            return Err(Fault::Damaged);
        }
        let Some(header) = self.bytes.get(self.at..self.at + HEADER_BYTES) else {
            return Ok(None);
        };
        if &header[..4] != LOCAL_SIGNATURE {
            return Ok(None);
        }
        let flags = short(header, 6);
        let method = short(header, 8);
        let name_bytes = short(header, 26) as usize;
        let extra_bytes = short(header, 28) as usize;
        let name_at = self.at + HEADER_BYTES;
        let name = self.bytes.get(name_at..name_at + name_bytes).ok_or(Fault::Damaged)?;
        let name = String::from_utf8(name.to_vec()).map_err(|_| Fault::Damaged)?;

        let described = flags & DESCRIBED != 0;
        if flags & ENCRYPTED != 0 || !matches!(method, STORED | DEFLATED) || (described && method != DEFLATED) {
            return Err(Fault::Damaged);
        }
        let data_at = name_at + name_bytes + extra_bytes;
        if data_at > self.bytes.len() {
            return Err(Fault::Damaged);
        }

        self.at = data_at;
        self.open = Some(Entry {
            deflated: method == DEFLATED,
            described,
            checksum: long(header, 14),
            packed: long(header, 18) as usize,
            size: long(header, 22) as usize,
        });
        Ok(Some(name))
    }

    /// All of the file [`next_file`](Self::next_file) named, or `TooLarge` when it holds more than `max` bytes.
    pub fn read(&mut self, max: usize) -> Result<Vec<u8>, Fault> {
        let entry = self.open.take().ok_or(Fault::Damaged)?;
        let rest = &self.bytes[self.at..];

        if !entry.deflated {
            if entry.size > max {
                return Err(Fault::TooLarge);
            }
            let bytes = rest.get(..entry.size).ok_or(Fault::Damaged)?;
            if crc32(bytes) != entry.checksum {
                return Err(Fault::Damaged);
            }
            self.at += entry.size;
            return Ok(bytes.to_vec());
        }

        let (bytes, packed) = inflate(rest, max)?;
        self.at += packed;
        let (checksum, said_packed, said_size) = if entry.described {
            self.descriptor()?
        } else {
            (entry.checksum, entry.packed, entry.size)
        };
        if said_size != bytes.len() || said_packed != packed || crc32(&bytes) != checksum {
            return Err(Fault::Damaged);
        }
        Ok(bytes)
    }

    /// The checksum and the sizes written after a file, with or without their own signature.
    fn descriptor(&mut self) -> Result<(u32, usize, usize), Fault> {
        let rest = &self.bytes[self.at..];
        let skip = if rest.starts_with(DESCRIPTOR_SIGNATURE) { 4 } else { 0 };
        let fields = rest.get(skip..skip + 12).ok_or(Fault::Damaged)?;
        self.at += skip + 12;
        Ok((long(fields, 0), long(fields, 4) as usize, long(fields, 8) as usize))
    }
}

/// What `input` unfolds into, and how many of its bytes that took. Stops at `max` bytes.
fn inflate(input: &[u8], max: usize) -> Result<(Vec<u8>, usize), Fault> {
    let mut state = Box::<DecompressorOxide>::default();
    let mut out = vec![0u8; (max + 1).min(64 * 1024)];
    let (mut read, mut written) = (0, 0);

    loop {
        let (status, consumed, produced) = decompress(
            &mut state,
            &input[read..],
            &mut out,
            written,
            TINFL_FLAG_USING_NON_WRAPPING_OUTPUT_BUF,
        );
        read += consumed;
        written += produced;

        match status {
            TINFLStatus::Done if written > max => return Err(Fault::TooLarge),
            TINFLStatus::Done => {
                out.truncate(written);
                return Ok((out, read));
            }
            TINFLStatus::HasMoreOutput if out.len() > max => return Err(Fault::TooLarge),
            TINFLStatus::HasMoreOutput => {
                let larger = (out.len() * 2).min(max + 1);
                out.resize(larger, 0);
            }
            _ => return Err(Fault::Damaged),
        }
    }
}

fn short(bytes: &[u8], at: usize) -> u16 {
    u16::from_le_bytes([bytes[at], bytes[at + 1]])
}

fn long(bytes: &[u8], at: usize) -> u32 {
    u32::from_le_bytes([bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]])
}

#[cfg(test)]
mod tests {
    use std::collections::BTreeMap;

    use super::*;
    use crate::support::luma_file;

    const PNG: &[u8] = b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR\0\0\0\x02\0\0\0\x02\x08\x06\0\0\0rest";

    fn written() -> Vec<u8> {
        let pictures = BTreeMap::from([("pictures/a.png".to_string(), PNG.to_vec())]);
        luma_file::archive(b"{\"id\":\"x\"}", Some(b"{}"), &pictures).unwrap()
    }

    /// A file kept deflated, as an archiver would: one stored block, then the checksum and sizes.
    fn deflated(name: &str, bytes: &[u8], described: bool) -> Vec<u8> {
        let mut block = vec![1u8];
        block.extend((bytes.len() as u16).to_le_bytes());
        block.extend((!(bytes.len() as u16)).to_le_bytes());
        block.extend(bytes);

        let mut out = LOCAL_SIGNATURE.to_vec();
        let flags = if described { DESCRIBED } else { 0 };
        out.extend(20u16.to_le_bytes());
        out.extend(flags.to_le_bytes());
        out.extend(DEFLATED.to_le_bytes());
        out.extend([0u8; 4]);
        let sums: Vec<u8> = [crc32(bytes), block.len() as u32, bytes.len() as u32]
            .iter()
            .flat_map(|value| value.to_le_bytes())
            .collect();
        out.extend(if described { vec![0u8; 12] } else { sums.clone() });
        out.extend((name.len() as u16).to_le_bytes());
        out.extend(0u16.to_le_bytes());
        out.extend(name.as_bytes());
        out.extend(&block);
        if described {
            out.extend(DESCRIPTOR_SIGNATURE);
            out.extend(sums);
        }
        out
    }

    #[test]
    fn it_reads_what_the_studio_writes_in_the_order_it_lies() {
        let bytes = written();
        let mut archive = Archive::new(&bytes);

        assert_eq!(archive.next_file(), Ok(Some("pack.json".to_string())));
        assert_eq!(archive.read(100), Ok(b"{\"id\":\"x\"}".to_vec()));
        assert_eq!(archive.next_file(), Ok(Some("theme.json".to_string())));
        assert_eq!(archive.read(100), Ok(b"{}".to_vec()));
        assert_eq!(archive.next_file(), Ok(Some("pictures/a.png".to_string())));
        assert_eq!(archive.read(100), Ok(PNG.to_vec()));
        assert_eq!(archive.next_file(), Ok(None));
    }

    #[test]
    fn a_file_over_its_limit_is_too_large_before_it_is_read() {
        let bytes = written();
        let mut archive = Archive::new(&bytes);

        archive.next_file().unwrap();
        assert_eq!(archive.read(5), Err(Fault::TooLarge));
    }

    #[test]
    fn a_changed_byte_or_a_cut_file_is_damaged() {
        let mut changed = written();
        let at = changed.windows(2).position(|pair| pair == b"id").unwrap();
        changed[at] = b'x';
        let mut archive = Archive::new(&changed);
        archive.next_file().unwrap();
        assert_eq!(archive.read(100), Err(Fault::Damaged));

        let whole = written();
        let mut archive = Archive::new(&whole[..36]);
        assert_eq!(archive.next_file(), Err(Fault::Damaged));
    }

    #[test]
    fn something_that_is_no_archive_holds_no_files() {
        assert_eq!(Archive::new(b"").next_file(), Ok(None));
        assert_eq!(
            Archive::new(b"<html>not an archive at all, whatever it says</html>").next_file(),
            Ok(None)
        );
    }

    #[test]
    fn deflated_files_are_unfolded_and_checked() {
        for described in [false, true] {
            let mut bytes = deflated("pack.json", b"{\"id\":\"deflated\"}", described);
            bytes.extend(deflated("b.txt", b"second", described));
            let mut archive = Archive::new(&bytes);

            assert_eq!(archive.next_file(), Ok(Some("pack.json".to_string())));
            assert_eq!(archive.read(100), Ok(b"{\"id\":\"deflated\"}".to_vec()));
            assert_eq!(archive.next_file(), Ok(Some("b.txt".to_string())));
            assert_eq!(archive.read(6), Ok(b"second".to_vec()));
            assert_eq!(archive.next_file(), Ok(None));
        }
    }

    #[test]
    fn a_deflated_file_is_cut_off_at_its_limit_whatever_it_claims() {
        // 200 000 zeroes in a few hundred bytes, claiming to be 10 bytes long.
        let zeroes = vec![0u8; 200_000];
        let packed = miniz_oxide::deflate::compress_to_vec(&zeroes, 9);
        let mut bytes = LOCAL_SIGNATURE.to_vec();
        bytes.extend(20u16.to_le_bytes());
        bytes.extend(0u16.to_le_bytes());
        bytes.extend(DEFLATED.to_le_bytes());
        bytes.extend([0u8; 4]);
        bytes.extend(crc32(&zeroes).to_le_bytes());
        bytes.extend((packed.len() as u32).to_le_bytes());
        bytes.extend(10u32.to_le_bytes());
        bytes.extend(9u16.to_le_bytes());
        bytes.extend(0u16.to_le_bytes());
        bytes.extend(b"pack.json");
        bytes.extend(&packed);
        assert!(bytes.len() < 1000);

        let mut archive = Archive::new(&bytes);
        archive.next_file().unwrap();
        assert_eq!(archive.read(100_000), Err(Fault::TooLarge));

        // Within the limit it is read, and then its false size gives it away.
        let mut archive = Archive::new(&bytes);
        archive.next_file().unwrap();
        assert_eq!(archive.read(1_000_000), Err(Fault::Damaged));
    }

    #[test]
    fn encrypted_files_and_other_ways_of_packing_are_refused() {
        let mut encrypted = written();
        encrypted[6] = 1;
        assert_eq!(Archive::new(&encrypted).next_file(), Err(Fault::Damaged));

        let mut other = written();
        other[8] = 12;
        assert_eq!(Archive::new(&other).next_file(), Err(Fault::Damaged));
    }
}
