use std::collections::{BTreeMap, BTreeSet};

use laravel::model::update;
use laravel::time::Timestamp;
use serde_json::{Map, Value, json};

use crate::models::{
    Pack, PackItem, PackLandscape, PackLook, PackPicture, PackScene, PackStatus, PackThought, Sprite, User,
};
use crate::support::artwork;
use crate::support::catalog::Catalog;
use crate::support::content_pack::{self, ColourBook, MAX_OWN};
use crate::support::{luma_file, picture};

/// Everything a pack holds, loaded together to check, export or review it.
pub struct PackParts {
    pub sprites: Vec<Sprite>,
    pub looks: Vec<PackLook>,
    pub items: Vec<PackItem>,
    pub scenes: Vec<PackScene>,
    pub landscapes: Vec<PackLandscape>,
    pub thoughts: Vec<PackThought>,
    pub pictures: Vec<PackPicture>,
}

impl PackParts {
    pub async fn of(pack: &Pack) -> laravel::Result<Self> {
        Ok(Self {
            sprites: pack.sprites().order_by(Sprite::name.asc()).get().await?,
            looks: pack.looks().order_by(PackLook::key.asc()).get().await?,
            items: pack.items().order_by(PackItem::key.asc()).get().await?,
            scenes: pack.scenes().order_by(PackScene::key.asc()).get().await?,
            landscapes: pack
                .landscapes()
                .with(PackLandscape::other)
                .order_by(PackLandscape::key.asc())
                .get()
                .await?,
            thoughts: pack.thoughts().order_by(PackThought::id.asc()).get().await?,
            pictures: pack.pictures().order_by(PackPicture::path.asc()).get().await?,
        })
    }

    fn has_picture(&self, path: &str) -> bool {
        self.pictures.iter().any(|picture| picture.path == path)
    }

    fn sprite(&self, slot: &str) -> Option<&Sprite> {
        self.sprites.iter().find(|sprite| sprite.slot.as_deref() == Some(slot))
    }
}

/// The slot of an item's drawing for `stage`.
pub fn item_slot(item: &str, stage: &str) -> String {
    format!("item:{item}:{stage}")
}

/// The slot of one of a scene's drawings.
pub fn scene_slot(scene: &str, name: &str) -> String {
    format!("scene:{scene}:{name}")
}

/// What still keeps a pack from being exported or sent for review, in words for its creator.
pub fn problems(pack: &Pack, parts: &PackParts) -> Vec<String> {
    if parts.sprites.is_empty()
        && parts.looks.is_empty()
        && parts.scenes.is_empty()
        && parts.landscapes.is_empty()
        && parts.thoughts.is_empty()
        && pack.theme.is_none()
    {
        return vec!["The pack has nothing in it yet.".to_string()];
    }

    let mut problems: Vec<String> = parts
        .sprites
        .iter()
        .filter_map(|sprite| drawing_problem(sprite, parts))
        .collect();
    problems.extend(missing_companions(&parts.sprites));
    problems.extend(item_problems(parts));
    problems.extend(scene_problems(parts));
    problems.extend(look_problems(parts));
    problems.extend(landscape_problems(parts));
    problems.extend(picture_problems(parts));
    if let Some(problem) = colour_problem(pack, parts) {
        problems.push(problem);
    }
    problems
}

fn drawing_problem(sprite: &Sprite, parts: &PackParts) -> Option<String> {
    let name = &sprite.name;

    let Ok(artwork) = sprite.artwork() else {
        return Some(format!("\"{name}\" has a damaged drawing. Open it and save it again."));
    };
    if artwork.is_blank() {
        return Some(format!("\"{name}\" is empty."));
    }
    if let Some(frame) = artwork.blank_frame() {
        return Some(format!("Frame {frame} of \"{name}\" is empty."));
    }

    let Some(key) = sprite.slot.as_deref() else {
        return Some(format!(
            "\"{name}\" is a drawing of its own: add it as one of the pack's things to bring it to the launcher."
        ));
    };
    if let Some(look) = sprite.look.as_deref()
        && look != "snow"
        && !parts.looks.iter().any(|own| own.key == look)
    {
        return Some(format!("\"{name}\" is drawn for a look the pack no longer has."));
    }
    if key.starts_with("item:") || key.starts_with("scene:") {
        return None;
    }
    let Some(slot) = Catalog::luma().slot(key) else {
        return Some(format!(
            "\"{name}\" is no longer a sprite of the launcher. Remove it and redesign the one that took its place."
        ));
    };
    if slot.width != sprite.width || slot.height != sprite.height {
        return Some(format!("\"{name}\" must be {}x{} pixels.", slot.width, slot.height));
    }

    (slot.frames != sprite.frames).then(|| format!("\"{name}\" must have {} frames.", slot.frames))
}

/// Redesigning one sprite of a group, such as a tree with and without fruit, calls for the others.
fn missing_companions(sprites: &[Sprite]) -> Vec<String> {
    let catalog = Catalog::luma();
    let drawn: BTreeSet<&str> = sprites
        .iter()
        .filter(|sprite| sprite.look.is_none())
        .filter_map(|sprite| sprite.slot.as_deref())
        .collect();
    let groups: BTreeSet<&str> = drawn
        .iter()
        .filter_map(|key| catalog.slot(key)?.group.as_deref())
        .collect();

    groups
        .into_iter()
        .flat_map(|group| catalog.group(group))
        .filter(|slot| !drawn.contains(slot.key.as_str()))
        .map(|slot| {
            format!(
                "\"{}\" is missing: it goes together with the rest of its set.",
                slot.label
            )
        })
        .collect()
}

fn item_problems(parts: &PackParts) -> Vec<String> {
    parts
        .items
        .iter()
        .flat_map(|item| {
            PackItem::stages(&item.kind)
                .iter()
                .filter(|stage| parts.sprite(&item_slot(&item.key, stage)).is_none())
                .map(move |stage| format!("\"{}\" has no {stage} drawing yet.", item.key))
        })
        .collect()
}

fn scene_problems(parts: &PackParts) -> Vec<String> {
    let mut problems = Vec::new();
    for scene in &parts.scenes {
        match scene.backdrop.as_deref() {
            None => problems.push(format!("Scene \"{}\" has no backdrop yet.", scene.key)),
            Some(path) if !parts.has_picture(path) => problems.push(format!(
                "Scene \"{}\" names a backdrop the pack no longer has.",
                scene.key
            )),
            Some(_) => {}
        }
        for actor in scene.actors.as_array().into_iter().flatten() {
            let sprite = actor["sprite"].as_str().unwrap_or_default();
            if parts.sprite(&scene_slot(&scene.key, sprite)).is_none() {
                problems.push(format!(
                    "Scene \"{}\" places \"{sprite}\", which is not drawn yet.",
                    scene.key
                ));
            }
        }
    }
    problems
}

fn look_problems(parts: &PackParts) -> Vec<String> {
    parts
        .looks
        .iter()
        .filter(|look| look.wallpaper.as_deref().is_some_and(|path| !parts.has_picture(path)))
        .map(|look| format!("Look \"{}\" names a wallpaper the pack no longer has.", look.key))
        .collect()
}

/// Pictures LUMA would turn away: it shows none wider or taller than [`luma_file::MAX_SIDE`], and
/// keeps a pack brought as a file only if every picture in it has a plain name.
fn picture_problems(parts: &PackParts) -> Vec<String> {
    parts
        .pictures
        .iter()
        .filter_map(|picture| {
            if picture.width > luma_file::MAX_SIDE || picture.height > luma_file::MAX_SIDE {
                Some(format!(
                    "Picture \"{}\" is larger than {} pixels a side. Replace it with a smaller one.",
                    picture.path,
                    luma_file::MAX_SIDE
                ))
            } else if !luma_file::is_plain_path(&picture.path) {
                Some(format!(
                    "Picture \"{}\" has a name LUMA cannot keep. Remove it and add it again with another name.",
                    picture.path
                ))
            } else {
                None
            }
        })
        .collect()
}

fn landscape_problems(parts: &PackParts) -> Vec<String> {
    parts
        .landscapes
        .iter()
        .filter(|landscape| landscape.moods.is_empty())
        .map(|landscape| {
            format!(
                "Landscape \"{}\" suits no mood yet. Choose at least one.",
                landscape.key
            )
        })
        .collect()
}

fn colour_problem(pack: &Pack, parts: &PackParts) -> Option<String> {
    let mut book = ColourBook::new(&pack.glow_colours);
    for sprite in &parts.sprites {
        if let Ok(artwork) = sprite.artwork() {
            book.write(&artwork);
        }
    }
    let own = book.own().len();

    book.overflows().then(|| {
        format!(
            "The drawings use {own} colours the launcher does not have; a pack may bring {MAX_OWN}. Reuse the launcher's colours or merge close ones."
        )
    })
}

/// Marks the pack as drawn for the launcher's catalog of today, once nothing in it is out of date.
pub async fn bring_up_to_date(mut pack: Pack) -> laravel::Result<Pack> {
    let current = Catalog::luma().version();
    if pack.catalog_version != current {
        update!(pack {
            catalog_version: current
        })
        .await?;
    }

    Ok(pack)
}

pub async fn submit(mut pack: Pack) -> laravel::Result<Pack> {
    update!(pack {
        status: PackStatus::Submitted,
        submitted_at: laravel::now(),
        review_note: None::<String>,
        reviewed_at: None::<Timestamp>,
    })
    .await?;

    Ok(pack)
}

pub async fn withdraw(mut pack: Pack) -> laravel::Result<Pack> {
    update!(pack {
        status: PackStatus::Draft,
        submitted_at: None::<Timestamp>
    })
    .await?;

    Ok(pack)
}

pub async fn review(mut pack: Pack, approved: bool, note: Option<String>) -> laravel::Result<Pack> {
    let status = if approved {
        PackStatus::Approved
    } else {
        PackStatus::Rejected
    };

    update!(pack {
        status,
        review_note: note,
        reviewed_at: laravel::now()
    })
    .await?;

    Ok(pack)
}

/// The id a pack goes by inside the launcher: its name made safe, and its number so two packs of the
/// same name never take each other's place.
pub fn pack_id(pack: &Pack) -> String {
    let slug: String = pack
        .name
        .to_ascii_lowercase()
        .chars()
        .map(|letter| if letter.is_ascii_alphanumeric() { letter } else { '-' })
        .collect();
    let slug: Vec<&str> = slug.split('-').filter(|part| !part.is_empty()).collect();
    let suffix = format!("-{}", pack.id);
    let room = 32 - suffix.len();
    let mut name = slug.join("-");
    name.truncate(room);
    let name = name.trim_end_matches('-');

    if name.is_empty() {
        format!("pack{suffix}")
    } else {
        format!("{name}{suffix}")
    }
}

/// The file a pack leaves the studio as: the pack as `docs/content-packs.md` in LUMA lays it down, with
/// its pictures and theme, ready for LUMA's `tools/content-pack/build-pack.mjs`.
pub fn export(pack: &Pack, author: &User, parts: &PackParts) -> Value {
    let mut book = ColourBook::new(&pack.glow_colours);

    let sprites: Vec<Value> = parts
        .sprites
        .iter()
        .filter_map(|sprite| {
            let slot = sprite.slot.as_deref()?;
            let artwork = sprite.artwork().ok()?;
            let holds = artwork::parse_holds(sprite.frames, &sprite.holds).unwrap_or_default();
            let mut entry = json!({
                "slot": slot,
                "width": sprite.width,
                "height": sprite.height,
                "frames": book.write(&artwork),
                "holds": holds,
            });
            if let Some(look) = &sprite.look {
                entry["look"] = json!(look);
            }
            Some(entry)
        })
        .collect();

    let colours: Vec<Value> = book
        .own()
        .into_iter()
        .take(MAX_OWN)
        .map(|(rgb, glow)| json!({ "rgb": rgb, "glow": glow }))
        .collect();

    let looks: Vec<Value> = parts
        .looks
        .iter()
        .map(|look| {
            let mut entry = json!({ "id": look.key, "names": look.names, "base": look.base, "ground": look.ground });
            if let Some(wallpaper) = &look.wallpaper {
                entry["wallpaper"] = json!(wallpaper);
            }
            entry
        })
        .collect();

    let items: Vec<Value> = parts
        .items
        .iter()
        .map(|item| {
            json!({
                "id": item.key,
                "names": item.names,
                "kind": item.kind,
                "price": item.price,
                "sell": item.sell,
                "xp": item.xp,
                "level": item.level,
                "growMinutes": item.grow_minutes,
                "regrowMinutes": item.regrow_minutes,
                "turns": item.turns,
            })
        })
        .collect();

    let scenes: Vec<Value> = parts
        .scenes
        .iter()
        .map(|scene| {
            let mut entry = json!({
                "id": scene.key,
                "names": scene.names,
                "backdrop": scene.backdrop,
                "artTop": scene.art_top,
                "glow": content_pack::glow_colours(&scene.glow),
                "lights": scene.lights,
                "actors": scene.actors,
                "rain": scene.rain,
            });
            if let Some(height) = scene.art_height {
                entry["artHeight"] = json!(height);
            }
            if let Some(window) = &scene.window {
                entry["window"] = window.clone();
            }
            entry
        })
        .collect();

    let landscapes: Vec<Value> = parts.landscapes.iter().map(landscape_entry).collect();

    let thoughts: Vec<Value> = parts
        .thoughts
        .iter()
        .map(|thought| {
            let mut entry = json!({ "mood": thought.mood, "texts": thought.texts });
            if let Some(landscape) = &thought.landscape {
                entry["landscape"] = json!(landscape);
            }
            entry
        })
        .collect();

    let mut files = Map::new();
    for landscape in &parts.landscapes {
        let (picture, map) = landscape.paths();
        files.insert(picture, json!(landscape.picture));
        files.insert(map, json!(landscape.map));
        if let Some(other) = landscape.other.as_ref() {
            let (picture, map) = landscape.other_paths();
            files.insert(picture, json!(other.picture));
            files.insert(map, json!(other.map));
        }
    }
    let used: BTreeSet<String> = parts
        .looks
        .iter()
        .filter_map(|look| look.wallpaper.clone())
        .chain(parts.scenes.iter().filter_map(|scene| scene.backdrop.clone()))
        .chain(pack.theme.iter().flat_map(|theme| theme_pictures(theme)))
        .collect();
    for picture in parts
        .pictures
        .iter()
        .filter(|picture| used.contains(picture.path.as_str()))
    {
        files.insert(picture.path.clone(), json!(picture.data));
    }
    if let Some(theme) = &pack.theme {
        files.insert(
            "theme.json".into(),
            json!(crate::support::picture::base64_encode(theme.as_bytes())),
        );
    }

    json!({
        "format": "luma-studio-export",
        "version": 1,
        "pack": {
            "format": "luma-content-pack",
            "version": 1,
            "id": pack_id(pack),
            "name": pack.name,
            "author": author.name,
            "description": pack.description.clone().unwrap_or_default(),
            "credits": pack.credits.as_deref().unwrap_or_default().lines().map(str::trim).filter(|line| !line.is_empty()).collect::<Vec<_>>(),
            "catalog": pack.catalog_version,
            "colours": colours,
            "sprites": sprites,
            "looks": looks,
            "items": items,
            "scenes": scenes,
            "landscapes": landscapes,
            "thoughts": thoughts,
        },
        "files": files,
    })
}

/// The pack as one `.luma` file, for LUMA to bring in without an app: what [`export`] holds, laid
/// out as LUMA's `docs/content-packs.md` asks of such a file. `Err` says, in words for whoever made
/// the pack, why it cannot leave as a file: LUMA would refuse it, so it is not handed out.
pub fn luma_file(pack: &Pack, author: &User, parts: &PackParts) -> Result<Vec<u8>, String> {
    let exported = export(pack, author, parts);
    let pack_json = exported["pack"].to_string();

    let mut theme = None;
    let mut pictures = BTreeMap::new();
    for (path, data) in exported["files"].as_object().into_iter().flatten() {
        let bytes = data
            .as_str()
            .and_then(picture::base64_decode)
            .ok_or_else(|| format!("{path} cannot be read."))?;
        if path == luma_file::THEME {
            theme = Some(bytes);
        } else {
            pictures.insert(path.clone(), bytes);
        }
    }
    // LUMA refuses a file that lacks a picture its pack names, so that is said here, by name.
    if let Some(missing) = named_pictures(&exported["pack"])
        .into_iter()
        .find(|path| !pictures.contains_key(path))
    {
        return Err(format!("The pack names the picture {missing}, which it no longer has."));
    }

    luma_file::archive(pack_json.as_bytes(), theme.as_deref(), &pictures)
}

/// Every picture an exported `pack.json` names: the wallpapers of its looks, the backdrops of its
/// scenes, and the picture and map of each hour of its landscapes.
fn named_pictures(pack: &Value) -> BTreeSet<String> {
    let list = |key: &str| pack[key].as_array().into_iter().flatten();
    let mut named = BTreeSet::new();
    named.extend(
        list("looks")
            .filter_map(|look| look["wallpaper"].as_str())
            .map(str::to_string),
    );
    named.extend(
        list("scenes")
            .filter_map(|scene| scene["backdrop"].as_str())
            .map(str::to_string),
    );
    for landscape in list("landscapes") {
        for hour in [landscape, &landscape["otherHour"]] {
            named.extend(
                ["picture", "map"]
                    .iter()
                    .filter_map(|key| hour[*key].as_str())
                    .map(str::to_string),
            );
        }
    }
    named
}

fn landscape_entry(landscape: &PackLandscape) -> Value {
    let (picture, map) = landscape.paths();
    let moods: Vec<&str> = landscape.moods.split(',').filter(|mood| !mood.is_empty()).collect();
    let mut entry = json!({
        "id": landscape.key,
        "names": landscape.names,
        "picture": picture,
        "map": map,
        "moods": moods,
        "byDay": landscape.by_day,
        "mist": { "rgb": landscape.mist_rgb, "percent": landscape.mist_percent },
        "leaves": landscape.leaves,
    });
    hang(&mut entry, landscape.moon.as_ref(), landscape.lamp.as_ref());
    if let Some(other) = landscape.other.as_ref() {
        let (picture, map) = landscape.other_paths();
        let mut hour = json!({
            "picture": picture,
            "map": map,
            "mist": { "rgb": other.mist_rgb, "percent": other.mist_percent },
            "leaves": other.leaves,
        });
        hang(&mut hour, other.moon.as_ref(), other.lamp.as_ref());
        entry["otherHour"] = hour;
    }
    entry
}

/// Writes down the moon and the lamp of a landscape that has them.
fn hang(entry: &mut Value, moon: Option<&Value>, lamp: Option<&Value>) {
    for (name, thing) in [("moon", moon), ("lamp", lamp)] {
        if let Some(thing) = thing {
            entry[name] = thing.clone();
        }
    }
}

/// The pictures a theme file names: its wallpaper and those of its looks.
pub fn theme_pictures(theme: &str) -> Vec<String> {
    let Ok(json) = serde_json::from_str::<Value>(theme) else {
        return Vec::new();
    };
    let mut paths: Vec<String> = Vec::new();
    if let Some(path) = json["wallpaper"].as_str() {
        paths.push(path.to_string());
    }
    if let Some(looks) = json["lookWallpapers"].as_object() {
        paths.extend(looks.values().filter_map(Value::as_str).map(str::to_string));
    }
    paths
}
