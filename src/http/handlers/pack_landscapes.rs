//! A pack's landscapes for the launcher's point of view scene: a picture with its map, what it suits, its
//! moon, its lamp and its mist.

use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::{Value, json};

use crate::http::handlers::pack_looks::{is_thing_key, names};
use crate::http::handlers::packs::{self, PackSummary};
use crate::models::{Pack, PackLandscape, PackPolicy, PackThought, User};
use crate::support::content_pack::glow_colours;
use crate::support::picture;
use crate::support::point_of_view::{HEIGHT, MAX_LANDSCAPES, WIDTH, moods};

const MOONS: [&str; 3] = ["violet", "silver", "amber"];

#[laravel::input]
#[validate(authenticated)]
pub struct NewLandscape {
    #[validate(required, max_length(24))]
    pub key: String,
    #[validate(required, max_length(24), not_regex(r"[<>]"))]
    pub name: String,
    #[validate(max_length(24), not_regex(r"[<>]"))]
    pub name_es: Option<String>,
    /// Whether the picture is lit by day; by night where it is not said.
    pub by_day: Option<bool>,
    #[validate(required, image, max_kilobytes(2048))]
    pub picture: UploadedFile,
    #[validate(required, image, max_kilobytes(2048))]
    pub map: UploadedFile,
}

#[laravel::input]
#[validate(authenticated)]
pub struct LandscapeForm {
    #[validate(required, max_length(24), not_regex(r"[<>]"))]
    pub name: String,
    #[validate(max_length(24), not_regex(r"[<>]"))]
    pub name_es: Option<String>,
    /// What it suits, separated by commas.
    #[validate(max_length(200))]
    pub moods: Option<String>,
    pub by_day: bool,
    #[validate(max_length(400))]
    pub moon: Option<String>,
    #[validate(max_length(200))]
    pub lamp: Option<String>,
    #[validate(required, max_length(7))]
    pub mist_rgb: String,
    #[validate(min_value(0), max_value(200))]
    pub mist_percent: u32,
    #[validate(min_value(0), max_value(6))]
    pub leaves: u32,
}

/// The picture as base64 when it is a PNG of a landscape's size.
pub async fn drawing(file: UploadedFile) -> laravel::Result<Option<String>> {
    let bytes = file.bytes().await?;
    let fits = picture::content_type(&bytes) == Some("image/png") && picture::size(&bytes) == Some((WIDTH, HEIGHT));

    Ok(fits.then(|| picture::base64_encode(&bytes)))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    Valid(form): Valid<NewLandscape>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;

    if !is_thing_key(&form.key) {
        invalid!(key => "Use 2 to 24 lower-case letters, numbers or hyphens, starting with a letter or number.");
    }
    if pack.landscapes().count().await? >= MAX_LANDSCAPES {
        invalid!(key => format!("A pack has at most {MAX_LANDSCAPES} landscapes."));
    }
    if pack
        .landscapes()
        .filter(PackLandscape::key.eq(form.key.as_str()))
        .exists()
        .await?
    {
        invalid!(key => "The pack already has a landscape of this name.");
    }
    let Some(picture) = drawing(form.picture).await? else {
        invalid!(picture => "A landscape is a PNG of 360 by 540 pixels.");
    };
    let Some(map) = drawing(form.map).await? else {
        invalid!(map => "A landscape's map is a PNG of 360 by 540 pixels.");
    };

    let landscape = create!(PackLandscape {
        pack: &pack,
        key: form.key,
        names: names(&form.name, form.name_es.as_deref()),
        by_day: form.by_day.unwrap_or_default(),
        picture,
        map,
    })
    .await?;

    Ok(redirect!(edit, &pack, &landscape))
}

/// The page a landscape is worked on. Whoever may see the pack may look; only its creator may change it.
pub async fn edit(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    mut landscape: PackLandscape,
) -> laravel::Result<Page> {
    user.authorize(PackPolicy::view, &pack).await?;
    laravel::abort_unless(landscape.pack_id == pack.id, 404)?;

    landscape.load(PackLandscape::other).await?;
    let editable = user.can(PackPolicy::update, &pack).await?;
    let thoughts = pack.thoughts().order_by(PackThought::id.asc()).get().await?;
    let sprites = pack.sprites().count().await?;
    let summary = PackSummary::of(&pack, sprites, None);

    Ok(inertia::render(
        "Packs/Landscape",
        props! { pack => summary, landscape, thoughts, editable },
    ))
}

/// The JSON in `text`: `Some(None)` when there is none, `None` when it does not parse.
fn parsed(text: Option<&str>) -> Option<Option<Value>> {
    match text.map(str::trim).filter(|text| !text.is_empty()) {
        None => Some(None),
        Some(text) => serde_json::from_str(text).ok().map(Some),
    }
}

/// A place on the picture.
fn spot(value: &Value) -> Option<Value> {
    let x = value["x"].as_i64().filter(|x| (0..i64::from(WIDTH)).contains(x))?;
    let y = value["y"].as_i64().filter(|y| (0..i64::from(HEIGHT)).contains(y))?;

    Some(json!({ "x": x, "y": y }))
}

fn moon_of(value: Value) -> Option<Value> {
    let style = value["style"].as_str().filter(|style| MOONS.contains(style))?;
    let (high, low) = (spot(&value["high"])?, spot(&value["low"])?);

    Some(json!({ "style": style, "high": high, "low": low }))
}

/// What hangs in a landscape, once it is known to be right: its moon, its lamp and the colour of its mist.
pub struct Air {
    pub moon: Option<Value>,
    pub lamp: Option<Value>,
    pub mist_rgb: String,
}

impl Air {
    /// The moon and the lamp are JSON, empty where there is none.
    pub fn of(moon: Option<&str>, lamp: Option<&str>, mist_rgb: &str) -> laravel::Result<Self> {
        let moon = match parsed(moon) {
            Some(None) => None,
            Some(Some(moon)) => match moon_of(moon) {
                Some(moon) => Some(moon),
                None => invalid!(moon => "Give the moon a style and its two places on the picture."),
            },
            None => invalid!(moon => "This is not valid JSON."),
        };
        let lamp = match parsed(lamp) {
            Some(None) => None,
            Some(Some(lamp)) => match spot(&lamp) {
                Some(lamp) => Some(lamp),
                None => invalid!(lamp => "Put the lamp on the picture."),
            },
            None => invalid!(lamp => "This is not valid JSON."),
        };
        let Some(mist_rgb) = glow_colours(mist_rgb).into_iter().next() else {
            invalid!(mist_rgb => "The colour of the mist is #rrggbb.");
        };

        Ok(Self { moon, lamp, mist_rgb })
    }
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    mut landscape: PackLandscape,
    Valid(form): Valid<LandscapeForm>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(landscape.pack_id == pack.id, 404)?;

    let Some(moods) = moods(form.moods.as_deref().unwrap_or_default()) else {
        invalid!(moods => "Choose moods from the list.");
    };
    let air = Air::of(form.moon.as_deref(), form.lamp.as_deref(), &form.mist_rgb)?;

    update!(landscape {
        names: names(&form.name, form.name_es.as_deref()),
        moods: moods.join(","),
        by_day: form.by_day,
        moon: air.moon,
        lamp: air.lamp,
        mist_rgb: air.mist_rgb,
        mist_percent: form.mist_percent,
        leaves: form.leaves,
    })
    .await?;

    Ok(Redirect::back())
}

/// The landscape goes; the thoughts written for it stay, free to go with any other.
pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    landscape: PackLandscape,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(landscape.pack_id == pack.id, 404)?;

    for mut thought in pack
        .thoughts()
        .filter(PackThought::landscape.eq(landscape.key.as_str()))
        .get()
        .await?
    {
        update!(thought {
            landscape: None::<String>
        })
        .await?;
    }
    landscape.delete().await?;

    Ok(redirect!(packs::show, &pack))
}
