//! A pack's looks for the island: names, how it behaves, ground colours and a wallpaper.

use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::{Map, Value, json};

use crate::http::handlers::packs;
use crate::models::{Pack, PackLook, PackPicture, PackPolicy, Sprite, User};
use crate::support::content_pack::glow_colours;

/// The colours of the ground a look may set, as the launcher names them.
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

const KEY_RULES: &str = "Use 2 to 24 lower-case letters, numbers or hyphens, starting with a letter or number.";

#[laravel::input]
#[validate(authenticated)]
pub struct LookForm {
    #[validate(required, max_length(24))]
    pub key: String,
    #[validate(required, max_length(24), not_regex(r"[<>]"))]
    pub name: String,
    #[validate(max_length(24), not_regex(r"[<>]"))]
    pub name_es: Option<String>,
    #[validate(required, one_of("meadow", "snow"))]
    pub base: String,
    /// `role=#rrggbb` separated by commas.
    #[validate(max_length(400))]
    pub ground: Option<String>,
    #[validate(max_length(80))]
    pub wallpaper: Option<String>,
}

/// Whether `key` may name a thing of a pack inside the launcher.
pub fn is_thing_key(key: &str) -> bool {
    (2..=24).contains(&key.len())
        && key.starts_with(|first: char| first.is_ascii_lowercase() || first.is_ascii_digit())
        && key
            .chars()
            .all(|letter| letter.is_ascii_lowercase() || letter.is_ascii_digit() || letter == '-')
}

/// Names by language from an English name and an optional Spanish one.
pub fn names(english: &str, spanish: Option<&str>) -> Value {
    let mut names = Map::new();
    names.insert("en".into(), json!(english.trim()));
    if let Some(spanish) = spanish.map(str::trim).filter(|name| !name.is_empty()) {
        names.insert("es".into(), json!(spanish));
    }
    Value::Object(names)
}

fn ground(list: Option<&str>) -> laravel::Result<Value> {
    let mut ground = Map::new();
    for pair in list
        .unwrap_or_default()
        .split(',')
        .map(str::trim)
        .filter(|pair| !pair.is_empty())
    {
        let Some((role, colour)) = pair.split_once('=') else {
            invalid!(ground => "Give each colour as role=#rrggbb.");
        };
        if !GROUND_ROLES.contains(&role) || glow_colours(colour).len() != 1 {
            invalid!(ground => format!("\"{role}\" is not a colour of the ground the launcher knows."));
        }
        ground.insert(role.to_string(), json!(colour.to_ascii_lowercase()));
    }
    Ok(Value::Object(ground))
}

async fn ensure_picture(pack: &Pack, path: Option<&str>) -> laravel::Result<()> {
    if let Some(path) = path
        && !pack.pictures().filter(PackPicture::path.eq(path)).exists().await?
    {
        invalid!(wallpaper => "Upload the picture first.");
    }
    Ok(())
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    Valid(form): Valid<LookForm>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;

    if !is_thing_key(&form.key) || matches!(form.key.as_str(), "meadow" | "snow") {
        invalid!(key => KEY_RULES);
    }
    if pack
        .looks()
        .filter(PackLook::key.eq(form.key.as_str()))
        .exists()
        .await?
    {
        invalid!(key => "The pack already has a look of this name.");
    }
    let ground = ground(form.ground.as_deref())?;
    let wallpaper = form.wallpaper.filter(|path| !path.is_empty());
    ensure_picture(&pack, wallpaper.as_deref()).await?;
    let names = names(&form.name, form.name_es.as_deref());

    create!(PackLook {
        pack: &pack,
        key: form.key,
        names,
        base: form.base,
        ground,
        wallpaper,
    })
    .await?;

    Ok(redirect!(packs::show, &pack))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    mut look: PackLook,
    Valid(form): Valid<LookForm>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(look.pack_id == pack.id, 404)?;

    let ground = ground(form.ground.as_deref())?;
    let wallpaper = form.wallpaper.filter(|path| !path.is_empty());
    ensure_picture(&pack, wallpaper.as_deref()).await?;
    let names = names(&form.name, form.name_es.as_deref());

    update!(look {
        names,
        base: form.base,
        ground,
        wallpaper
    })
    .await?;

    Ok(Redirect::back())
}

/// The look goes, and with it the drawings made for it.
pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    look: PackLook,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(look.pack_id == pack.id, 404)?;

    for sprite in pack.sprites().filter(Sprite::look.eq(look.key.as_str())).get().await? {
        sprite.delete().await?;
    }
    look.delete().await?;

    Ok(redirect!(packs::show, &pack))
}
