//! The studio for programs: what an assistant or a script needs to make a pack without a browser.
//!
//! Everything here is open and only reads: the launcher's catalog, the format, and checks that say
//! what LUMA would do with a pack. What these modules say is English for programs to act on, so it
//! is not part of the studio's translations.

pub mod check;
pub mod mcp;
pub mod pack_reader;
pub mod picture_claim;
pub mod reference;
pub mod zip_stream;
