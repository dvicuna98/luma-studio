//! Reads a `pack.json` the way LUMA does (`ContentPackParser` in the launcher, laid down in its
//! `docs/content-packs.md`), so a pack made outside the studio can be told what a phone would say.
//!
//! The checks run in the launcher's order and stop where it stops: the first thing that breaks the
//! format refuses the pack, with the reason. What LUMA lets through but skips, cuts or clamps is
//! gathered as notes, which the launcher itself never tells anyone.

use std::collections::BTreeSet;

use serde::Serialize;
use serde_json::{Map, Value};

use crate::support::catalog::Catalog;
use crate::support::point_of_view;

pub const FORMAT: &str = "luma-content-pack";
pub const VERSION: i64 = 1;

pub const MAX_COLOURS: usize = 48;
pub const MAX_SPRITE_SIDE: i64 = 128;
pub const MAX_FRAMES: usize = 8;
pub const MAX_SPRITES: usize = 400;
pub const MAX_LOOKS: usize = 12;
pub const MAX_ITEMS: usize = 40;
pub const MAX_SCENES: usize = 6;
pub const MAX_LANDSCAPES: usize = 12;
pub const MAX_THOUGHTS: usize = 200;
pub const MAX_CREDITS: usize = 20;
pub const MAX_LIGHTS: usize = 8;
pub const MAX_ACTORS: usize = 16;
pub const MAX_MINUTES: i64 = 1440;
pub const MAX_COINS: i64 = 5000;
pub const MAX_LEAVES: i64 = 6;
pub const MAX_THOUGHT: usize = 80;
pub const MAX_NAME: usize = 24;
pub const MAX_ICON_SIDE: i64 = 16;
pub const MAX_ITEM_SIDE: i64 = 48;
pub const MAX_ACTOR_SIDE: i64 = 64;
/// JSON nested deeper than this is refused: no pack needs it.
pub const MAX_DEPTH: usize = 64;

pub const BUILT_IN_LOOKS: [&str; 2] = ["meadow", "snow"];
pub const GROUND_ROLES: [&str; 8] = [
    "grass",
    "grassDark",
    "grassLight",
    "grassEdge",
    "soil",
    "soilDark",
    "path",
    "pathDark",
];
pub const ITEM_KINDS: [&str; 4] = ["crop", "tree", "decor", "animal"];
pub const ITEM_STAGES: [&str; 3] = ["icon", "growing", "ripe"];
pub const CUES: [&str; 7] = ["always", "day", "night", "rain", "music", "charging", "lowBattery"];
pub const MOONS: [&str; 3] = ["violet", "silver", "amber"];

const MIST: &str = "#8a94b8";
/// More notes than this say nothing new.
const MAX_NOTES: usize = 60;

type Object = Map<String, Value>;

/// What a pack's picture is for, which decides the size it must have.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Role {
    /// Shown behind the island while a look is worn: any size up to the largest side.
    Wallpaper,
    /// A scene's backdrop: a PNG, 160–320 wide and 100–400 tall.
    Backdrop,
    /// What a landscape shows: exactly 360 by 540.
    Landscape,
    /// A landscape's map of depth and movement: exactly 360 by 540.
    Map,
}

#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize)]
pub struct Picture {
    pub path: String,
    pub role: Role,
    /// The look, scene or landscape that names it.
    pub of: String,
}

/// A pack LUMA would read, as far as its `pack.json` says.
#[derive(Debug, Default, Serialize)]
pub struct Reading {
    pub id: String,
    pub name: String,
    pub author: String,
    pub description: String,
    pub catalog: i64,
    pub colours: usize,
    pub sprites: usize,
    pub looks: usize,
    pub items: usize,
    pub scenes: usize,
    pub landscapes: usize,
    pub thoughts: usize,
    /// Every picture the pack names: the only files, with its theme's own, a `.luma` file may carry.
    pub pictures: Vec<Picture>,
    /// What LUMA would skip, cut or change without saying so.
    #[serde(skip)]
    pub notes: Vec<String>,
}

struct Sprite {
    slot: String,
    look: Option<String>,
    width: i64,
    height: i64,
    frames: usize,
}

struct Item {
    id: String,
    grows: bool,
}

struct Scene {
    id: String,
    actors: Vec<String>,
}

/// The pack in `text`, or why LUMA would refuse it.
pub fn read(text: &str) -> Result<Reading, String> {
    let json: Value = serde_json::from_str(text).map_err(|error| {
        format!(
            "pack.json is not valid JSON (line {}, column {}).",
            error.line(),
            error.column()
        )
    })?;
    if depth(&json) > MAX_DEPTH {
        return Err(format!("pack.json is nested deeper than {MAX_DEPTH} levels."));
    }
    let Value::Object(json) = json else {
        return Err("pack.json is not a JSON object.".to_string());
    };

    let mut notes = Vec::new();
    if string(json.get("format")) != FORMAT {
        return Err(format!(
            "It is not a LUMA content pack: \"format\" must be \"{FORMAT}\"."
        ));
    }
    let version = whole(json.get("version")).map_or(-1, to_int);
    if !(1..=VERSION).contains(&version) {
        return Err(format!(
            "It is made for a newer LUMA: \"version\" is {version} and must be {VERSION}."
        ));
    }
    let id = string(json.get("id"));
    if !is_id(&id, 32) {
        return Err(
            "Its \"id\" is not valid: use 2 to 32 of a-z, 0-9 and -, starting with a letter or a digit.".to_string(),
        );
    }

    let colours = list(&json, "colours", MAX_COLOURS, |colour| {
        colour_of(&string(colour.get("rgb")))
    })?;
    let looks = list(&json, "looks", MAX_LOOKS, |look| look_of(look, &mut notes))?;
    unique(looks.iter().map(|(id, _)| id), "looks")?;
    let look_ids: BTreeSet<&str> = BUILT_IN_LOOKS
        .into_iter()
        .chain(looks.iter().map(|(id, _)| id.as_str()))
        .collect();
    let items = list(&json, "items", MAX_ITEMS, |item| item_of(item, &mut notes))?;
    unique(items.iter().map(|item| &item.id), "items")?;
    let mut pictures = Vec::new();
    let scenes = list(&json, "scenes", MAX_SCENES, |scene| {
        scene_of(scene, &mut pictures, &mut notes)
    })?;
    unique(scenes.iter().map(|scene| &scene.id), "scenes")?;
    let landscapes = list(&json, "landscapes", MAX_LANDSCAPES, |landscape| {
        landscape_of(landscape, &mut pictures, &mut notes)
    })?;
    unique(landscapes.iter(), "landscapes")?;
    let landscape_ids: BTreeSet<&str> = landscapes.iter().map(String::as_str).collect();
    let thoughts = list(&json, "thoughts", MAX_THOUGHTS, |thought| {
        thought_of(thought, &landscape_ids)
    })?;
    let sprites = list(&json, "sprites", MAX_SPRITES, |sprite| {
        sprite_of(sprite, colours.len(), &look_ids, &mut notes)
    })?;

    let name = pack_text(&json, "name", 40, &mut notes)?;
    let author = pack_text(&json, "author", 40, &mut notes)?;
    let description = pack_text(&json, "description", 200, &mut notes)?;
    let credits = json.get("credits").and_then(Value::as_array);
    if let Some(credits) = credits {
        if credits.len() > MAX_CREDITS {
            notes.push(format!(
                "Only the first {MAX_CREDITS} lines of \"credits\" are kept; the pack has {}.",
                credits.len()
            ));
        }
        for line in credits.iter().take(MAX_CREDITS) {
            plain(&string(Some(line)), 60, "a line of credits", &mut notes)?;
        }
    }

    for (look, wallpaper) in &looks {
        if let Some(path) = wallpaper {
            pictures.push(Picture {
                path: path.clone(),
                role: Role::Wallpaper,
                of: look.clone(),
            });
        }
    }
    pictures.sort();
    pictures.dedup();

    let catalog = whole(json.get("catalog")).map_or(1, to_int).max(1);
    if json.get("catalog").is_none() {
        notes.push(format!(
            "\"catalog\" is missing: LUMA takes it as 1. The current catalog is {}.",
            Catalog::luma().version()
        ));
    } else if catalog > i64::from(Catalog::luma().version()) {
        notes.push(format!(
            "\"catalog\" is {catalog}, but the newest catalog is {}.",
            Catalog::luma().version()
        ));
    }
    unknown_keys(
        &json,
        &[
            "format",
            "version",
            "id",
            "name",
            "author",
            "description",
            "credits",
            "catalog",
            "colours",
            "sprites",
            "looks",
            "items",
            "scenes",
            "landscapes",
            "thoughts",
        ],
        "pack.json",
        &mut notes,
    );
    sprite_notes(&sprites, &items, &scenes, &mut notes);
    if name.is_empty() {
        notes.push("The pack has no \"name\": LUMA shows its id instead.".to_string());
    }
    if notes.len() > MAX_NOTES {
        let more = notes.len() - MAX_NOTES;
        notes.truncate(MAX_NOTES);
        notes.push(format!("And {more} more of the same kind."));
    }

    Ok(Reading {
        name: if name.is_empty() { id.clone() } else { name },
        id,
        author,
        description,
        catalog,
        colours: colours.len(),
        sprites: sprites.len(),
        looks: looks.len(),
        items: items.len(),
        scenes: scenes.len(),
        landscapes: landscapes.len(),
        thoughts: thoughts.len(),
        pictures,
        notes,
    })
}

/// A plain relative path to a picture, as the contract allows in any pack.
pub fn is_picture_path(path: &str) -> bool {
    let lower = path.to_ascii_lowercase();
    (5..=80).contains(&units(path))
        && !path.starts_with('/')
        && !path.contains("..")
        && !path.contains('\\')
        && !path.contains(':')
        && (lower.ends_with(".png") || lower.ends_with(".webp"))
}

/// A path made of plain names only: letters, digits, `_`, `-` and `.`, none starting with a dot.
/// Narrower than what an app's pack may use, since on the phone these become files in LUMA's own storage.
pub fn is_plain_path(path: &str) -> bool {
    is_picture_path(path)
        && path.split('/').all(|name| {
            name.starts_with(|first: char| first.is_ascii_alphanumeric() || matches!(first, '_' | '-'))
                && name
                    .chars()
                    .all(|letter| letter.is_ascii_alphanumeric() || matches!(letter, '_' | '-' | '.'))
        })
}

/// The pictures a theme names that a pack may carry, or `None` when the theme is not a JSON object.
pub fn theme_pictures(theme: &str) -> Option<Vec<String>> {
    let json = serde_json::from_str::<Value>(theme)
        .ok()
        .filter(|json| depth(json) <= MAX_DEPTH)?;
    let json = json.as_object()?;
    let mut named = vec![string(json.get("wallpaper"))];
    if let Some(looks) = json.get("lookWallpapers").and_then(Value::as_object) {
        named.extend(looks.values().map(|path| string(Some(path))));
    }
    named.retain(|path| is_picture_path(path));
    named.sort();
    named.dedup();
    Some(named)
}

fn sprite_of(json: &Object, colours: usize, looks: &BTreeSet<&str>, notes: &mut Vec<String>) -> Result<Sprite, String> {
    let slot = string(json.get("slot"));
    if slot_of(&slot).is_none() {
        return Err(format!(
            "A sprite names no slot LUMA can read (\"{}\"): use a catalog sprite, item:<item id>:<icon|growing|ripe> or scene:<scene id>:<name>.",
            cut(&slot, 40)
        ));
    }
    let look = Some(string(json.get("look"))).filter(|look| !look.is_empty());
    if let Some(look) = &look
        && !looks.contains(look.as_str())
    {
        return Err(format!(
            "\"{slot}\" is drawn for the look \"{}\", which the pack does not have.",
            cut(look, 24)
        ));
    }
    let width = whole(json.get("width")).map_or(0, to_int);
    let height = whole(json.get("height")).map_or(0, to_int);
    if !(1..=MAX_SPRITE_SIDE).contains(&width) || !(1..=MAX_SPRITE_SIDE).contains(&height) {
        return Err(format!(
            "\"{slot}\" is {width} by {height} pixels: a sprite is between 1 and {MAX_SPRITE_SIDE} a side."
        ));
    }
    let Some(frames) = json.get("frames").and_then(Value::as_array) else {
        return Err(format!("\"{slot}\" has no drawing: \"frames\" is missing."));
    };
    if !(1..=MAX_FRAMES).contains(&frames.len()) {
        return Err(format!(
            "\"{slot}\" has {} frames: a sprite has 1 to {MAX_FRAMES}.",
            frames.len()
        ));
    }
    let pixels = (width * height) as usize;
    for (index, frame) in frames.iter().enumerate() {
        let hex = string(Some(frame));
        let frame = index + 1;
        if hex.len() != pixels * 2 {
            return Err(format!(
                "Frame {frame} of \"{slot}\" is not its size: {width} by {height} pixels take {} hex digits, and it has {}.",
                pixels * 2,
                hex.len()
            ));
        }
        for pair in hex.as_bytes().chunks(2) {
            let value = std::str::from_utf8(pair)
                .ok()
                .filter(|pair| pair.bytes().all(|digit| digit.is_ascii_hexdigit()))
                .and_then(|pair| usize::from_str_radix(pair, 16).ok());
            let Some(value) = value else {
                return Err(format!("Frame {frame} of \"{slot}\" is not hex: two digits a pixel."));
            };
            if value >= 0x80 && value - 0x80 >= colours {
                return Err(format!(
                    "\"{slot}\" uses the colour {value:02x}, which the pack does not list: \"colours\" has {colours}, so its own colours run from 80 to {}.",
                    if colours == 0 {
                        "none".to_string()
                    } else {
                        format!("{:02x}", 0x7f + colours)
                    }
                ));
            }
        }
    }
    match json.get("holds").and_then(Value::as_array) {
        Some(holds) if holds.len() != frames.len() => notes.push(format!(
            "\"{slot}\" has {} frames and {} holds: give one hold a frame, in milliseconds.",
            frames.len(),
            holds.len()
        )),
        None if frames.len() > 1 => notes.push(format!(
            "\"{slot}\" has {} frames and no \"holds\": each frame is held 0 milliseconds.",
            frames.len()
        )),
        _ => {}
    }

    Ok(Sprite {
        slot,
        look,
        width,
        height,
        frames: frames.len(),
    })
}

fn look_of(json: &Object, notes: &mut Vec<String>) -> Result<(String, Option<String>), String> {
    let id = string(json.get("id"));
    if !is_id(&id, MAX_NAME) || BUILT_IN_LOOKS.contains(&id.as_str()) {
        return Err(format!(
            "A look's id is not valid (\"{}\"): use 2 to 24 of a-z, 0-9 and -; meadow and snow are taken.",
            cut(&id, 24)
        ));
    }
    let what = format!("Look \"{id}\"");
    names(json, &what, notes)?;
    let base = string(json.get("base"));
    if !base.is_empty() && !BUILT_IN_LOOKS.contains(&base.as_str()) {
        notes.push(format!(
            "{what} has the base \"{}\": LUMA knows meadow and snow, and takes meadow.",
            cut(&base, 24)
        ));
    }
    if let Some(ground) = json.get("ground").and_then(Value::as_object) {
        for role in GROUND_ROLES {
            let colour = string(ground.get(role));
            if !colour.is_empty() {
                colour_of(&colour)?;
            }
        }
        unknown_keys(ground, &GROUND_ROLES, &format!("the ground of look \"{id}\""), notes);
    }
    let wallpaper = string(json.get("wallpaper"));
    let wallpaper = if wallpaper.is_empty() {
        None
    } else {
        Some(picture_of(&wallpaper)?)
    };
    unknown_keys(json, &["id", "names", "base", "ground", "wallpaper"], &what, notes);
    Ok((id, wallpaper))
}

fn item_of(json: &Object, notes: &mut Vec<String>) -> Result<Item, String> {
    let id = string(json.get("id"));
    if !is_id(&id, MAX_NAME) {
        return Err(format!(
            "An item's id is not valid (\"{}\"): use 2 to 24 of a-z, 0-9 and -.",
            cut(&id, 24)
        ));
    }
    let what = format!("Item \"{id}\"");
    let kind = string(json.get("kind"));
    if !ITEM_KINDS.contains(&kind.as_str()) {
        return Err(format!("{what} is of no known kind: use crop, tree, decor or animal."));
    }
    names(json, &what, notes)?;
    let grows = kind != "decor";
    clamped(json, "price", 0, 0, MAX_COINS, &what, notes);
    clamped(json, "xp", 0, 0, 100, &what, notes);
    clamped(json, "level", 1, 1, 30, &what, notes);
    if grows {
        clamped(json, "sell", 0, 0, MAX_COINS, &what, notes);
        clamped(json, "growMinutes", 1, 1, MAX_MINUTES, &what, notes);
    }
    if kind == "tree" || kind == "animal" {
        clamped(json, "regrowMinutes", 1, 1, MAX_MINUTES, &what, notes);
    }
    unknown_keys(
        json,
        &[
            "id",
            "names",
            "kind",
            "price",
            "sell",
            "xp",
            "level",
            "growMinutes",
            "regrowMinutes",
            "turns",
        ],
        &what,
        notes,
    );
    Ok(Item { id, grows })
}

fn scene_of(json: &Object, pictures: &mut Vec<Picture>, notes: &mut Vec<String>) -> Result<Scene, String> {
    let id = string(json.get("id"));
    if !is_id(&id, MAX_NAME) {
        return Err(format!(
            "A scene's id is not valid (\"{}\"): use 2 to 24 of a-z, 0-9 and -.",
            cut(&id, 24)
        ));
    }
    let what = format!("Scene \"{id}\"");
    if let Some(window) = json.get("window").and_then(Value::as_object) {
        colours_of(window.get("colours"))?;
        clamped(window, "x", 0, 0, 320, &what, notes);
        clamped(window, "y", 0, 0, 400, &what, notes);
        clamped(window, "width", 0, 1, 320, &what, notes);
        clamped(window, "height", 0, 1, 400, &what, notes);
    }
    names(json, &what, notes)?;
    let backdrop = picture_of(&string(json.get("backdrop")))
        .map_err(|problem| format!("{what} has no backdrop LUMA can read. {problem}"))?;
    if !backdrop.to_ascii_lowercase().ends_with(".png") {
        notes.push(format!("{what} has the backdrop {backdrop}: a backdrop is a PNG."));
    }
    colours_of(json.get("glow"))?;
    list(json, "lights", MAX_LIGHTS, |light| {
        let rgb = match light.get("rgb") {
            Some(rgb) => string(Some(rgb)),
            None => "#ffffff".to_string(),
        };
        colour_of(&rgb)?;
        clamped(light, "radius", 32, 4, 160, &what, notes);
        Ok(())
    })?;
    let actors = list(json, "actors", MAX_ACTORS, |actor| {
        let sprite = string(actor.get("sprite"));
        if !is_scene_sprite(&sprite) {
            return Err(format!(
                "An actor of scene \"{id}\" names no sprite (\"{}\"): use the <name> of one of its scene:{id}:<name> sprites.",
                cut(&sprite, 24)
            ));
        }
        let when = string(actor.get("when"));
        if !when.is_empty() && !CUES.contains(&when.as_str()) {
            return Err(format!(
                "An actor of scene \"{id}\" shows at \"{}\", which LUMA does not know: use always, day, night, rain, music, charging or lowBattery.",
                cut(&when, 20)
            ));
        }
        Ok(sprite)
    })?;
    unknown_keys(
        json,
        &[
            "id",
            "names",
            "backdrop",
            "artTop",
            "artHeight",
            "glow",
            "window",
            "lights",
            "actors",
            "rain",
        ],
        &what,
        notes,
    );
    pictures.push(Picture {
        path: backdrop,
        role: Role::Backdrop,
        of: id.clone(),
    });
    Ok(Scene { id, actors })
}

fn landscape_of(json: &Object, pictures: &mut Vec<Picture>, notes: &mut Vec<String>) -> Result<String, String> {
    let id = string(json.get("id"));
    if !is_id(&id, MAX_NAME) {
        return Err(format!(
            "A landscape's id is not valid (\"{}\"): use 2 to 24 of a-z, 0-9 and -.",
            cut(&id, 24)
        ));
    }
    let what = format!("Landscape \"{id}\"");
    let moods = json.get("moods").and_then(Value::as_array);
    for mood in moods.into_iter().flatten().take(point_of_view::MOODS.len()) {
        mood_of(&string(Some(mood)))?;
    }
    if moods.is_none_or(Vec::is_empty) {
        return Err(format!("{what} has no mood: give \"moods\" at least one."));
    }
    hour_of(json, &id, pictures)?;
    names(json, &what, notes)?;
    if let Some(other) = json.get("otherHour") {
        match other.as_object() {
            Some(other) => {
                hour_of(other, &id, pictures)?;
                unknown_keys(
                    other,
                    &["picture", "map", "moon", "lamp", "mist", "leaves"],
                    &format!("the other hour of landscape \"{id}\""),
                    notes,
                );
            }
            None => notes.push(format!(
                "{what} has an \"otherHour\" that is not an object: it is skipped."
            )),
        }
    }
    clamped(json, "leaves", 0, 0, MAX_LEAVES, &what, notes);
    unknown_keys(
        json,
        &[
            "id",
            "names",
            "picture",
            "map",
            "moods",
            "byDay",
            "moon",
            "lamp",
            "mist",
            "leaves",
            "otherHour",
        ],
        &what,
        notes,
    );
    Ok(id)
}

/// How a landscape is at one time of day.
fn hour_of(json: &Object, landscape: &str, pictures: &mut Vec<Picture>) -> Result<(), String> {
    let what = format!("Landscape \"{landscape}\"");
    let picture =
        picture_of(&string(json.get("picture"))).map_err(|problem| format!("{what} has no picture. {problem}"))?;
    let map = picture_of(&string(json.get("map"))).map_err(|problem| format!("{what} has no map. {problem}"))?;
    if let Some(moon) = json.get("moon").and_then(Value::as_object) {
        let style = string(moon.get("style"));
        if !style.is_empty() && !MOONS.contains(&style.as_str()) {
            return Err(format!(
                "The moon of landscape \"{landscape}\" is of no known style: use violet, silver or amber."
            ));
        }
        if moon.get("high").and_then(Value::as_object).is_none() || moon.get("low").and_then(Value::as_object).is_none()
        {
            return Err(format!(
                "The moon of landscape \"{landscape}\" hangs nowhere: give it \"high\" and \"low\", each with x and y."
            ));
        }
    }
    let mist = json.get("mist").and_then(Value::as_object);
    let rgb = match mist.and_then(|mist| mist.get("rgb")) {
        Some(rgb) => string(Some(rgb)),
        None => MIST.to_string(),
    };
    colour_of(&rgb)?;

    for (path, role) in [(picture, Role::Landscape), (map, Role::Map)] {
        pictures.push(Picture {
            path,
            role,
            of: landscape.to_string(),
        });
    }
    Ok(())
}

fn thought_of(json: &Object, landscapes: &BTreeSet<&str>) -> Result<(), String> {
    let Some(written) = json.get("texts").and_then(Value::as_object) else {
        return Err("A thought has no text: give it \"texts\", by language.".to_string());
    };
    let mut english = false;
    for (language, line) in written.iter().filter(|(language, _)| is_language(language)).take(40) {
        let line = trimmed(&string(Some(line)), MAX_THOUGHT + 1)?;
        if line.is_empty() {
            continue;
        }
        english |= language == "en";
        if units(&line) > MAX_THOUGHT {
            return Err(format!(
                "A thought is longer than {MAX_THOUGHT} characters (\"{}…\", in \"{language}\").",
                cut(&line, 30)
            ));
        }
    }
    if !english {
        return Err("A thought has no English text: \"texts\" needs \"en\".".to_string());
    }
    let landscape = string(json.get("landscape"));
    if !landscape.is_empty() && !landscapes.contains(landscape.as_str()) {
        return Err(format!(
            "A thought is for the landscape \"{}\", which the pack does not have.",
            cut(&landscape, 24)
        ));
    }
    mood_of(&string(json.get("mood")))
}

fn mood_of(mood: &str) -> Result<(), String> {
    if point_of_view::MOODS.contains(&mood) {
        return Ok(());
    }
    Err(format!(
        "\"{}\" is not a mood LUMA knows: use one of {}.",
        cut(mood, 20),
        point_of_view::MOODS.join(", ")
    ))
}

/// Names by language; English is required.
fn names(json: &Object, what: &str, notes: &mut Vec<String>) -> Result<(), String> {
    let Some(names) = json.get("names").and_then(Value::as_object) else {
        return Err(format!("{what} has no names: give it \"names\", by language."));
    };
    let mut english = false;
    for (language, name) in names.iter().filter(|(language, _)| is_language(language)).take(40) {
        let name = plain(&string(Some(name)), MAX_NAME, &format!("the name of {what}"), notes)?;
        english |= language == "en" && !name.is_empty();
    }
    if !english {
        return Err(format!("{what} has no English name: \"names\" needs \"en\"."));
    }
    if let Some(odd) = names.keys().find(|language| !is_language(language)) {
        notes.push(format!(
            "{what} has a name under \"{}\", which is no language code: it is skipped.",
            cut(odd, 12)
        ));
    }
    Ok(())
}

/// The drawings LUMA would read and then leave out, and the ones a pack's things still lack.
fn sprite_notes(sprites: &[Sprite], items: &[Item], scenes: &[Scene], notes: &mut Vec<String>) {
    let catalog = Catalog::luma();
    for sprite in sprites {
        let Sprite {
            slot,
            width,
            height,
            frames,
            ..
        } = sprite;
        let side = |max: i64| *width > max || *height > max;
        match slot_of(slot) {
            Some(Slot::Catalog) => match catalog.slot(slot) {
                None => notes.push(format!(
                    "LUMA has no sprite called \"{slot}\", so this drawing is skipped. The catalog lists the ones it has."
                )),
                Some(known) if i64::from(known.width) != *width || i64::from(known.height) != *height => {
                    notes.push(format!(
                        "\"{slot}\" is {width} by {height} pixels and must be {} by {}: LUMA skips it.",
                        known.width, known.height
                    ));
                }
                Some(known) if known.frames as usize != *frames => notes.push(format!(
                    "\"{slot}\" has {frames} frames and must have {}: LUMA skips it.",
                    known.frames
                )),
                Some(_) => {}
            },
            Some(Slot::Item { id, stage }) => {
                if !items.iter().any(|item| item.id == id) {
                    notes.push(format!(
                        "\"{slot}\" is drawn for the item \"{id}\", which the pack does not have."
                    ));
                } else if stage == "icon" && (*width != MAX_ICON_SIDE || *height != MAX_ICON_SIDE) {
                    notes.push(format!(
                        "\"{slot}\" is {width} by {height} pixels: an item's icon is {MAX_ICON_SIDE} by {MAX_ICON_SIDE}."
                    ));
                } else if stage != "icon" && side(MAX_ITEM_SIDE) {
                    notes.push(format!(
                        "\"{slot}\" is {width} by {height} pixels: what stands on the island is at most {MAX_ITEM_SIDE} a side."
                    ));
                }
            }
            Some(Slot::Scene { id }) => {
                if !scenes.iter().any(|scene| scene.id == id) {
                    notes.push(format!(
                        "\"{slot}\" is drawn for the scene \"{id}\", which the pack does not have."
                    ));
                } else if side(MAX_ACTOR_SIDE) {
                    notes.push(format!(
                        "\"{slot}\" is {width} by {height} pixels: a scene's sprite is at most {MAX_ACTOR_SIDE} a side."
                    ));
                }
            }
            None => {}
        }
    }

    let drawn = |slot: &str| {
        sprites
            .iter()
            .any(|sprite| sprite.slot == slot && sprite.look.is_none())
    };
    for item in items {
        for stage in ITEM_STAGES {
            if (stage != "growing" || item.grows) && !drawn(&format!("item:{}:{stage}", item.id)) {
                notes.push(format!(
                    "Item \"{}\" has no {stage} drawing: add a sprite with the slot item:{}:{stage} and no look.",
                    item.id, item.id
                ));
            }
        }
    }
    for scene in scenes {
        for actor in &scene.actors {
            if !sprites
                .iter()
                .any(|sprite| sprite.slot == format!("scene:{}:{actor}", scene.id))
            {
                notes.push(format!(
                    "An actor of scene \"{}\" names the sprite \"{actor}\", which the pack does not draw: add a sprite with the slot scene:{}:{actor}.",
                    scene.id, scene.id
                ));
            }
        }
    }
}

enum Slot<'a> {
    Catalog,
    Item { id: &'a str, stage: &'a str },
    Scene { id: &'a str },
}

/// What a sprite's slot names, or `None` when it is written in none of the three ways LUMA reads.
fn slot_of(slot: &str) -> Option<Slot<'_>> {
    let parts: Vec<&str> = slot.split(':').collect();
    match parts.as_slice() {
        [name] => {
            let plain = (2..=32).contains(&name.len())
                && name.starts_with(|first: char| first.is_ascii_alphabetic())
                && name.chars().all(|letter| letter.is_ascii_alphanumeric());
            plain.then_some(Slot::Catalog)
        }
        ["item", id, stage] => (is_id(id, MAX_NAME) && ITEM_STAGES.contains(stage)).then_some(Slot::Item { id, stage }),
        ["scene", id, name] => (is_id(id, MAX_NAME) && is_scene_sprite(name)).then_some(Slot::Scene { id }),
        _ => None,
    }
}

/// `[a-z0-9][a-z0-9-]{1,max-1}`.
fn is_id(id: &str, max: usize) -> bool {
    let plain = |letter: char| letter.is_ascii_lowercase() || letter.is_ascii_digit();
    (2..=max).contains(&id.len()) && id.starts_with(plain) && id.chars().all(|letter| plain(letter) || letter == '-')
}

/// `[a-zA-Z][a-zA-Z0-9-]{0,23}`.
fn is_scene_sprite(name: &str) -> bool {
    (1..=24).contains(&name.len())
        && name.starts_with(|first: char| first.is_ascii_alphabetic())
        && name
            .chars()
            .all(|letter| letter.is_ascii_alphanumeric() || letter == '-')
}

fn is_language(code: &str) -> bool {
    (2..=3).contains(&code.len()) && code.chars().all(|letter| letter.is_ascii_lowercase())
}

fn colour_of(colour: &str) -> Result<(), String> {
    let hex = colour.strip_prefix('#').unwrap_or_default();
    if colour.len() == 7 && hex.chars().all(|digit| digit.is_ascii_hexdigit()) {
        return Ok(());
    }
    Err(format!("\"{}\" is not a colour: write it as #rrggbb.", cut(colour, 12)))
}

fn colours_of(list: Option<&Value>) -> Result<(), String> {
    list.and_then(Value::as_array)
        .into_iter()
        .flatten()
        .take(32)
        .try_for_each(|colour| colour_of(&string(Some(colour))))
}

fn picture_of(path: &str) -> Result<String, String> {
    if is_picture_path(path) {
        return Ok(path.to_string());
    }
    Err(format!(
        "\"{}\" is not a picture of the pack: name a .png or .webp by a plain relative path of 5 to 80 characters.",
        cut(path, 40)
    ))
}

/// The objects under `key`, each read by `read`; a pack with more than `max` of them is refused.
fn list<T>(
    json: &Object,
    key: &str,
    max: usize,
    mut read: impl FnMut(&Object) -> Result<T, String>,
) -> Result<Vec<T>, String> {
    let Some(array) = json.get(key).and_then(Value::as_array) else {
        return Ok(Vec::new());
    };
    if array.len() > max {
        return Err(format!("It has {} {key}: a pack has at most {max}.", array.len()));
    }
    array
        .iter()
        .map(|entry| match entry.as_object() {
            Some(entry) => read(entry),
            None => Err(format!("One of its {key} is not an object.")),
        })
        .collect()
}

fn unique<'a>(ids: impl Iterator<Item = &'a String>, what: &str) -> Result<(), String> {
    let mut seen = BTreeSet::new();
    for id in ids {
        if !seen.insert(id) {
            return Err(format!("Two {what} share the id \"{id}\"."));
        }
    }
    Ok(())
}

/// The text under `key`, plain and cut to `max`, with a note when it had to be cut.
fn pack_text(json: &Object, key: &str, max: usize, notes: &mut Vec<String>) -> Result<String, String> {
    plain(&string(json.get(key)), max, &format!("the pack's {key}"), notes)
}

/// Text with no markup or control characters, trimmed and cut to `max`.
fn plain(text: &str, max: usize, what: &str, notes: &mut Vec<String>) -> Result<String, String> {
    let whole = text.trim();
    if units(whole) > max {
        notes.push(format!(
            "LUMA cuts {what} to {max} characters; it has {}.",
            units(whole)
        ));
    }
    trimmed(text, max)
}

fn trimmed(text: &str, max: usize) -> Result<String, String> {
    if text
        .chars()
        .any(|letter| letter.is_control() || matches!(letter, '<' | '>'))
    {
        return Err("Its text holds markup or control characters: text is plain, with no < or >.".to_string());
    }
    Ok(cut(text.trim(), max))
}

/// Notes when a number LUMA keeps within `min..=max` lies outside it.
fn clamped(json: &Object, key: &str, fallback: i64, min: i64, max: i64, what: &str, notes: &mut Vec<String>) {
    let value = whole(json.get(key)).map_or(fallback, to_int);
    if json.contains_key(key) && !(min..=max).contains(&value) {
        notes.push(format!(
            "{what} has \"{key}\" {value}: LUMA keeps it between {min} and {max}."
        ));
    }
}

fn unknown_keys(json: &Object, known: &[&str], what: &str, notes: &mut Vec<String>) {
    let unknown: Vec<&str> = json
        .keys()
        .map(String::as_str)
        .filter(|key| !known.contains(key))
        .take(6)
        .collect();
    if !unknown.is_empty() {
        notes.push(format!(
            "LUMA skips keys it does not know; {what} has: {}.",
            unknown.iter().map(|key| cut(key, 24)).collect::<Vec<_>>().join(", ")
        ));
    }
}

/// A value as text, the forgiving way LUMA asks for it: numbers and booleans as they are written.
fn string(value: Option<&Value>) -> String {
    match value {
        Some(Value::String(text)) => text.clone(),
        Some(Value::Number(number)) => number.to_string(),
        Some(Value::Bool(flag)) => flag.to_string(),
        _ => String::new(),
    }
}

/// A whole number, read as one where it is written as one, or else cut down from its fraction.
fn whole(value: Option<&Value>) -> Option<i64> {
    match value? {
        Value::Number(number) => number.as_i64().or_else(|| number.as_f64().map(|number| number as i64)),
        Value::String(text) => {
            let text = text.trim();
            text.parse::<i64>()
                .ok()
                .or_else(|| text.parse::<f64>().ok().map(|number| number as i64))
        }
        _ => None,
    }
}

/// A whole number as the launcher's 32 bits hold it.
fn to_int(number: i64) -> i64 {
    i64::from(number as i32)
}

/// How long LUMA counts a text to be.
fn units(text: &str) -> usize {
    text.encode_utf16().count()
}

/// The first `max` characters of `text`. What a pack wrote is said back in answers, so whatever
/// is not plain text is shown as `?`.
fn cut(text: &str, max: usize) -> String {
    let mut kept = String::new();
    let mut length = 0;
    for letter in text.chars() {
        length += letter.len_utf16();
        if length > max {
            break;
        }
        kept.push(if letter.is_control() || matches!(letter, '<' | '>') {
            '?'
        } else {
            letter
        });
    }
    kept
}

/// How deep `value` nests: 0 for a value that holds none.
pub fn depth(value: &Value) -> usize {
    match value {
        Value::Array(values) => 1 + values.iter().map(depth).max().unwrap_or(0),
        Value::Object(values) => 1 + values.values().map(depth).max().unwrap_or(0),
        _ => 0,
    }
}

#[cfg(test)]
pub mod tests {
    use serde_json::json;

    use super::*;

    /// A pack with one of everything, which LUMA reads without a word.
    pub fn whole_pack() -> Value {
        let house = Catalog::luma().slot("house").expect("the catalog has a house");
        let pixels = (house.width * house.height) as usize;
        json!({
            "format": "luma-content-pack",
            "version": 1,
            "id": "autumn-fair",
            "name": "Autumn fair",
            "author": "Ana",
            "description": "An island in autumn colours.",
            "credits": ["Ana: sprites"],
            "catalog": 1,
            "colours": [{ "rgb": "#c8642a" }, { "rgb": "#ffd27a", "glow": true }],
            "sprites": [
                { "slot": "house", "width": house.width, "height": house.height, "frames": ["80".repeat(pixels)], "holds": [0] },
                { "slot": "item:lavender:icon", "width": 16, "height": 16, "frames": ["06".repeat(256)], "holds": [0] },
                { "slot": "item:lavender:growing", "width": 8, "height": 8, "frames": ["00".repeat(64)], "holds": [0] },
                { "slot": "item:lavender:ripe", "width": 8, "height": 8, "frames": ["81".repeat(64)], "holds": [0] },
                { "slot": "scene:cabin:fire", "width": 4, "height": 4, "frames": ["80".repeat(16), "81".repeat(16)], "holds": [300, 300] }
            ],
            "looks": [{
                "id": "autumn",
                "names": { "en": "Autumn", "es": "Otoño" },
                "base": "meadow",
                "ground": { "grass": "#b8862e" },
                "wallpaper": "pictures/autumn.webp"
            }],
            "items": [{
                "id": "lavender", "names": { "en": "Lavender" }, "kind": "crop",
                "price": 40, "sell": 14, "xp": 4, "level": 3, "growMinutes": 30
            }],
            "scenes": [{
                "id": "cabin",
                "names": { "en": "Cabin" },
                "backdrop": "pictures/cabin.png",
                "glow": ["#ffd27a"],
                "window": { "colours": ["#9fd4ff"], "x": 92, "y": 20, "width": 60, "height": 62 },
                "lights": [{ "x": 40, "y": 60, "radius": 48, "rgb": "#ffcc88" }],
                "actors": [{ "sprite": "fire", "x": 120, "y": 90, "when": "night" }],
                "rain": true
            }],
            "landscapes": [{
                "id": "harbour",
                "names": { "en": "Harbour" },
                "picture": "landscapes/harbour.png",
                "map": "landscapes/harbour-map.png",
                "moods": ["longing"],
                "moon": { "style": "violet", "high": { "x": 290, "y": 80 }, "low": { "x": 222, "y": 250 } },
                "mist": { "rgb": "#6a59ad", "percent": 100 },
                "leaves": 2
            }],
            "thoughts": [{ "mood": "bonds", "texts": { "en": "Who would you call first?" }, "landscape": "harbour" }]
        })
    }

    fn refusal(change: impl FnOnce(&mut Value)) -> String {
        let mut pack = whole_pack();
        change(&mut pack);
        read(&pack.to_string()).expect_err("the pack is refused")
    }

    fn notes(change: impl FnOnce(&mut Value)) -> Vec<String> {
        let mut pack = whole_pack();
        change(&mut pack);
        read(&pack.to_string()).expect("the pack is read").notes
    }

    #[test]
    fn a_whole_pack_is_read_without_a_note() {
        let reading = read(&whole_pack().to_string()).unwrap();

        assert_eq!(reading.notes, Vec::<String>::new());
        assert_eq!(reading.id, "autumn-fair");
        assert_eq!(
            (reading.colours, reading.sprites, reading.looks, reading.items),
            (2, 5, 1, 1)
        );
        assert_eq!((reading.scenes, reading.landscapes, reading.thoughts), (1, 1, 1));
        let paths: Vec<(&str, Role)> = reading
            .pictures
            .iter()
            .map(|picture| (picture.path.as_str(), picture.role))
            .collect();
        assert_eq!(
            paths,
            vec![
                ("landscapes/harbour-map.png", Role::Map),
                ("landscapes/harbour.png", Role::Landscape),
                ("pictures/autumn.webp", Role::Wallpaper),
                ("pictures/cabin.png", Role::Backdrop),
            ]
        );
    }

    #[test]
    fn what_is_not_a_pack_is_refused() {
        assert!(read("{ not json").unwrap_err().contains("not valid JSON"));
        assert!(read("[]").unwrap_err().contains("not a JSON object"));
        assert!(read(&"[".repeat(70)).is_err());
        let deep = format!("{{\"a\":{}1{}}}", "[".repeat(65), "]".repeat(65));
        assert!(read(&deep).unwrap_err().contains("nested deeper"));
        assert!(refusal(|pack| pack["format"] = json!("zip")).contains("not a LUMA content pack"));
        assert!(refusal(|pack| pack["version"] = json!(2)).contains("newer LUMA"));
        assert!(refusal(|pack| pack["id"] = json!("Autumn Fair")).contains("\"id\" is not valid"));
        assert!(refusal(|pack| pack["id"] = json!("../../etc")).contains("\"id\" is not valid"));
    }

    #[test]
    fn markup_and_control_characters_are_refused_wherever_text_goes() {
        let markup = "holds markup or control characters";
        assert!(refusal(|pack| pack["name"] = json!("<script>alert(1)</script>")).contains(markup));
        assert!(refusal(|pack| pack["credits"] = json!(["fine", "bell\u{7}"])).contains(markup));
        assert!(refusal(|pack| pack["looks"][0]["names"]["es"] = json!("<b>Otoño</b>")).contains(markup));
        assert!(refusal(|pack| pack["thoughts"][0]["texts"]["en"] = json!("a\u{0}b")).contains(markup));
    }

    #[test]
    fn a_sprite_must_be_its_size_in_hex_and_in_colours_the_pack_lists() {
        assert!(refusal(|pack| pack["sprites"][0]["slot"] = json!("../house")).contains("names no slot"));
        assert!(refusal(|pack| pack["sprites"][0]["look"] = json!("winter")).contains("does not have"));
        assert!(refusal(|pack| pack["sprites"][0]["width"] = json!(4000)).contains("between 1 and 128"));
        assert!(refusal(|pack| pack["sprites"][1]["frames"] = json!([])).contains("1 to 8"));
        assert!(refusal(|pack| pack["sprites"][1]["frames"] = json!(["0606"])).contains("not its size"));
        assert!(refusal(|pack| pack["sprites"][1]["frames"] = json!(["zz".repeat(256)])).contains("not hex"));
        assert!(refusal(|pack| pack["sprites"][1]["frames"] = json!(["82".repeat(256)])).contains("does not list"));
        assert!(refusal(|pack| pack["sprites"][1]["frames"] = json!(["ff".repeat(256)])).contains("does not list"));
    }

    #[test]
    fn things_need_valid_ids_english_names_and_known_words() {
        assert!(refusal(|pack| pack["looks"][0]["id"] = json!("snow")).contains("look's id"));
        assert!(refusal(|pack| pack["looks"][0]["names"] = json!({ "es": "Otoño" })).contains("no English name"));
        assert!(refusal(|pack| pack["looks"][0]["ground"]["soil"] = json!("brown")).contains("not a colour"));
        assert!(refusal(|pack| pack["looks"][0]["wallpaper"] = json!("C:\\a.png")).contains("not a picture"));
        assert!(refusal(|pack| pack["looks"][0]["wallpaper"] = json!("../../a.png")).contains("not a picture"));
        assert!(refusal(|pack| pack["items"][0]["kind"] = json!("weapon")).contains("no known kind"));
        assert!(refusal(|pack| pack["scenes"][0]["backdrop"] = json!("cabin.gif")).contains("no backdrop"));
        assert!(refusal(|pack| pack["scenes"][0]["actors"][0]["when"] = json!("noon")).contains("does not know"));
        assert!(refusal(|pack| pack["scenes"][0]["actors"][0]["sprite"] = json!("9")).contains("names no sprite"));
        assert!(refusal(|pack| pack["landscapes"][0]["moods"] = json!([])).contains("no mood"));
        assert!(refusal(|pack| pack["landscapes"][0]["moods"] = json!(["joy"])).contains("not a mood"));
        assert!(refusal(|pack| pack["landscapes"][0]["moon"]["style"] = json!("green")).contains("no known style"));
        assert!(
            refusal(|pack| {
                pack["landscapes"][0]["moon"].as_object_mut().unwrap().remove("low");
            })
            .contains("hangs nowhere")
        );
        assert!(refusal(|pack| pack["thoughts"][0]["landscape"] = json!("moor")).contains("does not have"));
        assert!(refusal(|pack| pack["thoughts"][0]["texts"]["en"] = json!("a".repeat(81))).contains("longer than 80"));
        assert!(refusal(|pack| pack["thoughts"][0]["texts"] = json!({ "es": "Hola" })).contains("no English text"));
    }

    #[test]
    fn a_pack_holds_only_so_much_and_no_id_twice() {
        assert!(refusal(|pack| pack["colours"] = json!(vec![json!({ "rgb": "#000000" }); 49])).contains("at most 48"));
        assert!(
            refusal(|pack| {
                let look = pack["looks"][0].clone();
                pack["looks"].as_array_mut().unwrap().push(look);
            })
            .contains("Two looks share")
        );
        assert!(refusal(|pack| pack["items"] = json!(["lavender"])).contains("not an object"));
    }

    #[test]
    fn what_luma_would_skip_or_change_is_noted() {
        let said = |notes: &[String], part: &str| notes.iter().any(|note| note.contains(part));

        assert!(said(
            &notes(|pack| pack["sprites"][0]["slot"] = json!("spaceship")),
            "no sprite called"
        ));
        let smaller = notes(|pack| {
            pack["sprites"][0]["width"] = json!(2);
            pack["sprites"][0]["height"] = json!(2);
            pack["sprites"][0]["frames"] = json!(["80808080"]);
        });
        assert!(said(&smaller, "LUMA skips it"));
        assert!(said(
            &notes(|pack| pack["items"][0]["price"] = json!(90000)),
            "between 0 and 5000"
        ));
        assert!(said(
            &notes(|pack| pack["name"] = json!("n".repeat(41))),
            "to 40 characters"
        ));
        assert!(said(&notes(|pack| pack["colors"] = json!([])), "colors"));
        let undrawn = notes(|pack| {
            pack["sprites"].as_array_mut().unwrap().truncate(1);
        });
        assert!(said(&undrawn, "has no icon drawing"));
        assert!(said(&undrawn, "does not draw"));
    }

    #[test]
    fn only_plain_paths_may_travel_in_a_file() {
        assert!(is_plain_path("landscapes/harbour-map.png"));
        assert!(is_picture_path("my pictures/a.png") && !is_plain_path("my pictures/a.png"));
        assert!(!is_plain_path(".hidden/a.png"));
        assert!(!is_plain_path("a//b.png"));
        assert!(!is_picture_path("/etc/a.png"));
        assert!(!is_picture_path("a/../b.png"));
        assert!(!is_picture_path("http://x/a.png"));
        assert!(!is_picture_path("a.svg"));
    }

    #[test]
    fn a_theme_names_its_pictures() {
        let theme =
            r#"{ "wallpaper": "pictures/day.webp", "lookWallpapers": { "snow": "pictures/snow.png", "x": "a.gif" } }"#;

        assert_eq!(
            theme_pictures(theme),
            Some(vec!["pictures/day.webp".to_string(), "pictures/snow.png".to_string()])
        );
        assert_eq!(theme_pictures("{}"), Some(Vec::new()));
        assert_eq!(theme_pictures("not a theme"), None);
    }
}
