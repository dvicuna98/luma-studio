//! A pack's whole scenes for the living scene: a backdrop with its window, lights and actors.

use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::{Value, json};

use crate::http::handlers::pack_looks::{is_thing_key, names};
use crate::http::handlers::packs;
use crate::models::{Pack, PackPicture, PackPolicy, PackScene, User};
use crate::support::content_pack::glow_colours;

const CUES: [&str; 7] = ["always", "day", "night", "rain", "music", "charging", "lowBattery"];
const MAX_LIGHTS: usize = 8;
const MAX_ACTORS: usize = 16;

#[laravel::input]
#[validate(authenticated)]
pub struct NewScene {
    #[validate(required, max_length(24))]
    pub key: String,
    #[validate(required, max_length(24), not_regex(r"[<>]"))]
    pub name: String,
    #[validate(max_length(24), not_regex(r"[<>]"))]
    pub name_es: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct SceneForm {
    #[validate(required, max_length(24), not_regex(r"[<>]"))]
    pub name: String,
    #[validate(max_length(24), not_regex(r"[<>]"))]
    pub name_es: Option<String>,
    #[validate(max_length(80))]
    pub backdrop: Option<String>,
    #[validate(min_value(0), max_value(400))]
    pub art_top: u32,
    #[validate(min_value(0), max_value(400))]
    pub art_height: Option<u32>,
    #[validate(max_length(400))]
    pub glow: Option<String>,
    #[validate(max_length(2000))]
    pub window: Option<String>,
    #[validate(max_length(4000))]
    pub lights: Option<String>,
    #[validate(max_length(4000))]
    pub actors: Option<String>,
    pub rain: bool,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    Valid(form): Valid<NewScene>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;

    if !is_thing_key(&form.key) {
        invalid!(key => "Use 2 to 24 lower-case letters, numbers or hyphens, starting with a letter or number.");
    }
    if pack
        .scenes()
        .filter(PackScene::key.eq(form.key.as_str()))
        .exists()
        .await?
    {
        invalid!(key => "The pack already has a scene of this name.");
    }

    let names = names(&form.name, form.name_es.as_deref());
    create!(PackScene {
        pack: &pack,
        key: form.key,
        names
    })
    .await?;

    Ok(redirect!(packs::show, &pack))
}

/// The JSON in `text`: `Some(None)` when there is none, `None` when it does not parse.
fn parsed(text: Option<&str>) -> Option<Option<Value>> {
    match text.map(str::trim).filter(|text| !text.is_empty()) {
        None => Some(None),
        Some(text) => serde_json::from_str(text).ok().map(Some),
    }
}

fn number(value: &Value, key: &str, range: std::ops::RangeInclusive<i64>) -> Option<i64> {
    value[key].as_i64().filter(|number| range.contains(number))
}

fn window_of(value: Option<Value>) -> laravel::Result<Option<Value>> {
    let Some(value) = value else { return Ok(None) };
    let colours: Vec<String> = value["colours"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
        .flat_map(glow_colours)
        .collect();
    let (Some(x), Some(y), Some(width), Some(height)) = (
        number(&value, "x", 0..=320),
        number(&value, "y", 0..=400),
        number(&value, "width", 1..=320),
        number(&value, "height", 1..=400),
    ) else {
        invalid!(window => "Give the window a place and a size inside the backdrop.");
    };
    if colours.is_empty() {
        invalid!(window => "Pick the colours of the backdrop that show the sky.");
    }
    Ok(Some(
        json!({ "colours": colours, "x": x, "y": y, "width": width, "height": height }),
    ))
}

fn lights_of(value: Option<Value>) -> laravel::Result<Value> {
    let lights = value.unwrap_or_else(|| json!([]));
    let Some(list) = lights.as_array() else {
        invalid!(lights => "Lights are a list.")
    };
    if list.len() > MAX_LIGHTS {
        invalid!(lights => format!("A scene has at most {MAX_LIGHTS} lights."));
    }
    let mut clean = Vec::new();
    for light in list {
        let (Some(x), Some(y), Some(radius)) = (
            number(light, "x", 0..=320),
            number(light, "y", 0..=400),
            number(light, "radius", 4..=160),
        ) else {
            invalid!(lights => "Each light needs a place and a reach from 4 to 160 pixels.");
        };
        let rgb = light["rgb"].as_str().unwrap_or("#ffffff");
        if glow_colours(rgb).len() != 1 {
            invalid!(lights => "Each light's colour is #rrggbb.");
        }
        let upward = light["upward"].as_f64().unwrap_or(1.0).clamp(0.0, 1.0);
        clean.push(json!({ "x": x, "y": y, "radius": radius, "rgb": rgb.to_ascii_lowercase(), "upward": upward, "night": light["night"].as_bool().unwrap_or(false) }));
    }
    Ok(Value::Array(clean))
}

fn actors_of(value: Option<Value>) -> laravel::Result<Value> {
    let actors = value.unwrap_or_else(|| json!([]));
    let Some(list) = actors.as_array() else {
        invalid!(actors => "Actors are a list.")
    };
    if list.len() > MAX_ACTORS {
        invalid!(actors => format!("A scene has at most {MAX_ACTORS} actors."));
    }
    let mut clean = Vec::new();
    for actor in list {
        let sprite = actor["sprite"].as_str().unwrap_or_default();
        if !(1..=24).contains(&sprite.len())
            || !sprite
                .chars()
                .all(|letter| letter.is_ascii_alphanumeric() || letter == '-')
        {
            invalid!(actors => "Each actor names one of the scene's drawings.");
        }
        let (Some(x), Some(y)) = (number(actor, "x", -64..=320), number(actor, "y", -64..=400)) else {
            invalid!(actors => "Each actor needs a place.");
        };
        let when = actor["when"].as_str().unwrap_or("always");
        if !CUES.contains(&when) {
            invalid!(actors => format!("\"{when}\" is not a moment the launcher knows."));
        }
        clean.push(json!({ "sprite": sprite, "x": x, "y": y, "when": when }));
    }
    Ok(Value::Array(clean))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    mut scene: PackScene,
    Valid(form): Valid<SceneForm>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(scene.pack_id == pack.id, 404)?;

    let backdrop = form.backdrop.filter(|path| !path.is_empty());
    if let Some(path) = backdrop.as_deref() {
        let Some(picture) = pack.pictures().filter(PackPicture::path.eq(path)).first().await? else {
            invalid!(backdrop => "Upload the backdrop first.");
        };
        if picture.content_type != "image/png"
            || !(160..=320).contains(&picture.width)
            || !(100..=400).contains(&picture.height)
        {
            invalid!(backdrop => "A backdrop is a PNG from 160 to 320 pixels wide and 100 to 400 tall.");
        }
    }
    let Some(window) = parsed(form.window.as_deref()) else {
        invalid!(window => "This is not valid JSON.")
    };
    let Some(lights) = parsed(form.lights.as_deref()) else {
        invalid!(lights => "This is not valid JSON.")
    };
    let Some(actors) = parsed(form.actors.as_deref()) else {
        invalid!(actors => "This is not valid JSON.")
    };
    let window = window_of(window)?;
    let lights = lights_of(lights)?;
    let actors = actors_of(actors)?;
    let glow = glow_colours(form.glow.as_deref().unwrap_or_default())
        .into_iter()
        .collect::<Vec<_>>()
        .join(",");
    let names = names(&form.name, form.name_es.as_deref());
    let art_height = form.art_height.filter(|height| *height > 0);

    update!(scene {
        names,
        backdrop,
        art_top: form.art_top,
        art_height,
        glow,
        window,
        lights,
        actors,
        rain: form.rain,
    })
    .await?;

    Ok(Redirect::back())
}

/// The scene goes, and with it its drawings.
pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    scene: PackScene,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(scene.pack_id == pack.id, 404)?;

    let prefix = format!("scene:{}:", scene.key);
    for sprite in pack.sprites().get().await? {
        if sprite.slot.as_deref().is_some_and(|slot| slot.starts_with(&prefix)) {
            sprite.delete().await?;
        }
    }
    scene.delete().await?;

    Ok(redirect!(packs::show, &pack))
}
