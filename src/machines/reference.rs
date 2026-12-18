//! What a program needs to know to make a pack without the studio: the launcher's sprites and
//! palette, the numbers of the format, and the pages that explain it.
//!
//! The numbers come from the same constants the checks use, so what is said here is what is held to.

use serde_json::{Value, json};

use super::{check, pack_reader, picture_claim};
use crate::support::catalog::{Catalog, Slot};
use crate::support::point_of_view;

/// The first and last place of the launcher's palette that keep still; the others follow the hour.
const STILL_PLACES: (usize, usize) = (6, 74);
/// The window, lit at night.
const WINDOW_PLACE: usize = 27;

/// The short page for programs, at `/llms.txt`.
pub fn guide(site: &str) -> String {
    include_str!("../../resources/machines/llms.txt").replace("{site}", site)
}

/// The whole format, at `/llms-full.txt`.
pub fn format(site: &str) -> String {
    include_str!("../../resources/machines/pack-format.md").replace("{site}", site)
}

/// The launcher's sprites without their drawings, and its palette.
pub fn catalog(site: &str, category: Option<&str>) -> Value {
    let catalog = Catalog::luma();
    let sprites: Vec<Value> = catalog
        .slots()
        .iter()
        .filter(|slot| category.is_none_or(|category| slot.category == category))
        .map(|slot| {
            let mut sprite = sprite_facts(slot);
            sprite["drawing"] = json!(format!("{site}/api/catalog/{}", slot.key));
            sprite
        })
        .collect();

    json!({
        "version": catalog.version(),
        "about": "The sprites of the LUMA launcher a pack may redraw. A redrawn sprite keeps the slot's width, height and frame count, or LUMA skips it.",
        "categories": catalog.categories().iter().map(|category| json!({ "key": category.key, "label": category.label })).collect::<Vec<_>>(),
        "sprites": sprites,
        "palette": palette(),
    })
}

/// One sprite with the launcher's own drawing, or `None` when the catalog has no such sprite.
pub fn sprite(slot: &str) -> Option<Value> {
    let catalog = Catalog::luma();
    let slot = catalog.slot(slot)?;
    let mut sprite = sprite_facts(slot);
    sprite["catalog"] = json!(catalog.version());
    sprite["frames_hex"] = json!(slot.drawings());
    sprite["about"] = json!(
        "frames_hex holds the launcher's own drawing, one text a frame, two hex digits a pixel, row by row from the top: 00 is transparent, 01 to 7e are places of the palette. It can go into a pack's sprite as \"frames\" as it is."
    );
    Some(sprite)
}

/// The numbers and the words of the format.
pub fn rules() -> Value {
    json!({
        "format": pack_reader::FORMAT,
        "version": pack_reader::VERSION,
        "catalog": Catalog::luma().version(),
        "file": {
            "extension": ".luma",
            "order": [check::PACK, check::THEME, "the pictures those two name, each once"],
            "max_bytes": check::MAX_FILE_BYTES,
            "max_unpacked_bytes": check::MAX_UNPACKED_BYTES,
            "max_pack_json_bytes": check::MAX_PACK_BYTES,
            "max_theme_json_bytes": check::MAX_THEME_BYTES,
            "max_picture_bytes": check::MAX_PICTURE_BYTES,
            "max_picture_side": picture_claim::MAX_SIDE,
            "max_files": check::MAX_FILES,
            "path": "[A-Za-z0-9_-][A-Za-z0-9_.-]* joined by /, 5 to 80 characters, ending in .png or .webp",
            "pictures": ["png", "webp"],
        },
        "pack": {
            "id": "[a-z0-9][a-z0-9-]{1,31}",
            "thing_id": "[a-z0-9][a-z0-9-]{1,23}",
            "max_name": 40,
            "max_author": 40,
            "max_description": 200,
            "max_credits": pack_reader::MAX_CREDITS,
            "max_credit": 60,
            "max_thing_name": pack_reader::MAX_NAME,
            "max_colours": pack_reader::MAX_COLOURS,
            "max_sprites": pack_reader::MAX_SPRITES,
            "max_looks": pack_reader::MAX_LOOKS,
            "max_items": pack_reader::MAX_ITEMS,
            "max_scenes": pack_reader::MAX_SCENES,
            "max_landscapes": pack_reader::MAX_LANDSCAPES,
            "max_thoughts": pack_reader::MAX_THOUGHTS,
            "max_json_depth": pack_reader::MAX_DEPTH,
        },
        "sprite": {
            "max_side": pack_reader::MAX_SPRITE_SIDE,
            "max_frames": pack_reader::MAX_FRAMES,
            "item_icon_side": pack_reader::MAX_ICON_SIDE,
            "item_max_side": pack_reader::MAX_ITEM_SIDE,
            "scene_sprite_max_side": pack_reader::MAX_ACTOR_SIDE,
            "pixels": {
                "00": "transparent",
                "01-7e": "a place of the launcher's palette",
                "7f": "open sky",
                "80-af": "the pack's own colour, value minus 0x80",
            },
        },
        "look": { "bases": pack_reader::BUILT_IN_LOOKS, "ground": pack_reader::GROUND_ROLES },
        "item": {
            "kinds": pack_reader::ITEM_KINDS,
            "stages": pack_reader::ITEM_STAGES,
            "max_coins": pack_reader::MAX_COINS,
            "max_xp": 100,
            "max_level": 30,
            "max_minutes": pack_reader::MAX_MINUTES,
        },
        "scene": {
            "backdrop_width": [check::BACKDROP_WIDTH.0, check::BACKDROP_WIDTH.1],
            "backdrop_height": [check::BACKDROP_HEIGHT.0, check::BACKDROP_HEIGHT.1],
            "max_lights": pack_reader::MAX_LIGHTS,
            "max_actors": pack_reader::MAX_ACTORS,
            "cues": pack_reader::CUES,
        },
        "landscape": {
            "width": point_of_view::WIDTH,
            "height": point_of_view::HEIGHT,
            "moods": point_of_view::MOODS,
            "moons": pack_reader::MOONS,
            "max_leaves": pack_reader::MAX_LEAVES,
        },
        "thought": { "max_characters": pack_reader::MAX_THOUGHT, "moods": point_of_view::MOODS },
    })
}

fn sprite_facts(slot: &Slot) -> Value {
    json!({
        "slot": slot.key,
        "label": slot.label,
        "category": slot.category,
        "group": slot.group,
        "width": slot.width,
        "height": slot.height,
        "frames": slot.frames,
        "holds": slot.holds,
    })
}

/// The launcher's palette by pixel value. Places that follow the hour have no colour of their own to give.
fn palette() -> Vec<Value> {
    Catalog::luma()
        .palette()
        .iter()
        .enumerate()
        .map(|(position, rgb)| {
            let place = position + 1;
            let still = (STILL_PLACES.0..=STILL_PLACES.1).contains(&place) && place != WINDOW_PLACE && rgb != "#000000";
            let value = format!("{place:02x}");
            if still {
                json!({ "value": value, "rgb": rgb })
            } else if place == WINDOW_PLACE {
                json!({ "value": value, "rgb": null, "follows": "a window: dark by day, lit at night" })
            } else {
                json!({ "value": value, "rgb": null, "follows": "the hour, the weather or packs that are switched on" })
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_catalog_lists_every_sprite_with_its_size_and_where_its_drawing_is() {
        let catalog = catalog("https://studio.test", None);

        assert_eq!(
            catalog["sprites"].as_array().unwrap().len(),
            Catalog::luma().slots().len()
        );
        let house = catalog["sprites"]
            .as_array()
            .unwrap()
            .iter()
            .find(|sprite| sprite["slot"] == "house")
            .unwrap();
        assert_eq!(
            (house["width"].as_u64(), house["height"].as_u64()),
            (Some(60), Some(66))
        );
        assert_eq!(house["drawing"], "https://studio.test/api/catalog/house");
        assert!(house.get("frames_hex").is_none());
        assert_eq!(catalog["palette"][5]["value"], "06");
        assert_eq!(catalog["palette"][5]["rgb"], Catalog::luma().palette()[5]);
        assert!(catalog["palette"][0]["rgb"].is_null());
    }

    #[test]
    fn the_catalog_can_be_asked_for_one_category() {
        let pets = catalog("", Some("pet"));

        assert!(!pets["sprites"].as_array().unwrap().is_empty());
        assert!(
            pets["sprites"]
                .as_array()
                .unwrap()
                .iter()
                .all(|sprite| sprite["category"] == "pet")
        );
    }

    #[test]
    fn a_sprite_comes_with_the_launchers_drawing_frame_by_frame() {
        let windmill = sprite("windmill").unwrap();
        let frames = windmill["frames_hex"].as_array().unwrap();

        assert_eq!(frames.len(), 6);
        assert!(frames.iter().all(|frame| frame.as_str().unwrap().len() == 60 * 74 * 2));
        assert!(sprite("spaceship").is_none());
    }

    #[test]
    fn the_pages_name_the_site_they_are_read_from() {
        let guide = guide("https://studio.test");
        let format = format("https://studio.test");

        assert!(guide.starts_with("# LUMA Studio"));
        assert!(guide.contains("https://studio.test/mcp"));
        assert!(!guide.contains("{site}") && !format.contains("{site}"));
    }

    /// The format page is written by hand; these are the numbers in it that the checks hold to.
    #[test]
    fn the_format_page_says_the_numbers_the_checks_hold_to() {
        let format = format("");

        for said in [
            "32 MB",
            "48 MB",
            "8 MB",
            "64 KB",
            "4 MB",
            "4096",
            "160",
            "360 by 540",
            "up to 48",
            "128 by 128",
        ] {
            assert!(format.contains(said), "the format page does not say {said}");
        }
        for word in point_of_view::MOODS
            .iter()
            .chain(&pack_reader::CUES)
            .chain(&pack_reader::GROUND_ROLES)
            .chain(&pack_reader::ITEM_KINDS)
            .chain(&pack_reader::MOONS)
        {
            assert!(
                format.contains(&format!("`{word}`")),
                "the format page does not name {word}"
            );
        }
    }
}
