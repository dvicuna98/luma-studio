use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::http::handlers::packs::{self, PackSummary};
use crate::models::{Pack, PackLook, PackPolicy, PackScene, Sprite, User};
use crate::support::artwork::{self, Artwork, DEFAULT_HOLD, MAX_SIDE, MIN_CUSTOM_SIDE};
use crate::support::catalog::Catalog;
use crate::support::item_name;

/// Either `slot`, to redesign a launcher sprite, or the details of a new item.
#[laravel::input]
#[validate(authenticated)]
pub struct NewSprite {
    #[validate(max_length(64))]
    pub slot: Option<String>,
    #[validate(max_length(32))]
    pub name: Option<String>,
    #[validate(max_length(32))]
    pub category: Option<String>,
    pub width: Option<u32>,
    pub height: Option<u32>,
    /// With `slot`, a redesign for one look only: `snow`, or one of the pack's looks.
    #[validate(max_length(24))]
    pub look: Option<String>,
    /// A drawing of one of the pack's scenes: the scene, and the drawing's name in it.
    #[validate(max_length(24))]
    pub scene: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct Drawing {
    #[validate(max_length(2048))]
    pub palette: Option<String>,
    #[validate(required, max_length(131072))]
    pub pixels: String,
    /// How many frames `pixels` holds, one after the other; left out, the sprite keeps the frames it has.
    pub frames: Option<u32>,
    /// How long each frame is shown, in milliseconds separated by commas.
    #[validate(max_length(64))]
    pub holds: Option<String>,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    Valid(new): Valid<NewSprite>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;

    if pack.sprites().count().await? >= Pack::SPRITE_LIMIT {
        invalid!(name => "This pack is full.");
    }

    let sprite = match (new.slot.as_deref(), new.scene.as_deref()) {
        (_, Some(_)) => scene_drawing(&pack, new).await?,
        (Some(slot), None) => redesign(&pack, slot, new.look.as_deref().filter(|look| !look.is_empty())).await?,
        (None, None) => new_item(&pack, new).await?,
    };

    Ok(redirect!(edit, &pack, &sprite))
}

/// Adds a launcher sprite to the pack, starting from the launcher's own drawing, for every look or for one.
async fn redesign(pack: &Pack, key: &str, look: Option<&str>) -> laravel::Result<Sprite> {
    let catalog = Catalog::luma();
    let Some(slot) = catalog.slot(key) else {
        invalid!(slot => "The launcher has no such sprite.");
    };
    if let Some(look) = look
        && look != "snow"
        && !pack.looks().filter(PackLook::key.eq(look)).exists().await?
    {
        invalid!(look => "The pack has no such look.");
    }
    let name = match look {
        Some(look) => format!("{} {look}", slot.key),
        None => slot.key.clone(),
    };
    if is_taken(pack, &name).await? {
        invalid!(slot => "This sprite is already in the pack.");
    }

    let artwork = catalog.artwork(slot);

    create!(Sprite {
        pack,
        name: name.as_str(),
        look: look.map(str::to_string),
        slot: slot.key.as_str(),
        category: slot.category.as_str(),
        width: slot.width,
        height: slot.height,
        palette: artwork.palette(),
        pixels: artwork.pixels(),
        frames: slot.frames,
        holds: slot.holds(),
    })
    .await
}

async fn new_item(pack: &Pack, new: NewSprite) -> laravel::Result<Sprite> {
    let catalog = Catalog::luma();
    let name = new.name.unwrap_or_default();
    let category = new.category.unwrap_or_default();
    let sides = MIN_CUSTOM_SIDE..=MAX_SIDE;

    if !item_name::is_safe(&name) {
        invalid!(name => "Use 2 to 32 letters, numbers, spaces, hyphens or underscores, starting with a letter or number.");
    }
    if catalog.slot(&name).is_some() || is_taken(pack, &name).await? {
        invalid!(name => "This name is already in use.");
    }
    if !catalog.has_category(&category) {
        invalid!(category => "Choose one of the categories.");
    }
    let (Some(width), Some(height)) = (new.width, new.height) else {
        invalid!(width => "Give the item a width and a height.");
    };
    if !sides.contains(&width) || !sides.contains(&height) {
        invalid!(width => format!("Each side must be between {MIN_CUSTOM_SIDE} and {MAX_SIDE} pixels."));
    }

    let artwork = Artwork::blank(width, height);

    create!(Sprite {
        pack,
        name,
        category,
        width,
        height,
        palette: artwork.palette(),
        pixels: artwork.pixels(),
        frames: artwork.frames(),
        holds: "0",
    })
    .await
}

/// Adds a blank drawing to one of the pack's scenes, to be placed on it as an actor.
async fn scene_drawing(pack: &Pack, new: NewSprite) -> laravel::Result<Sprite> {
    let scene = new.scene.unwrap_or_default();
    let name = new.name.unwrap_or_default();
    if !pack.scenes().filter(PackScene::key.eq(scene.as_str())).exists().await? {
        invalid!(scene => "The pack has no such scene.");
    }
    if !(1..=24).contains(&name.len())
        || !name
            .chars()
            .all(|letter| letter.is_ascii_alphanumeric() || letter == '-')
        || !name.starts_with(|first: char| first.is_ascii_alphabetic())
    {
        invalid!(name => "Use letters, numbers and hyphens, starting with a letter.");
    }
    let (Some(width), Some(height)) = (new.width, new.height) else {
        invalid!(width => "Give the drawing a width and a height.");
    };
    if !(MIN_CUSTOM_SIDE..=64).contains(&width) || !(MIN_CUSTOM_SIDE..=64).contains(&height) {
        invalid!(width => format!("Each side must be between {MIN_CUSTOM_SIDE} and 64 pixels."));
    }
    let full_name = format!("{scene} {name}");
    if is_taken(pack, &full_name).await? {
        invalid!(name => "The scene already has a drawing of this name.");
    }

    let artwork = Artwork::blank(width, height);
    create!(Sprite {
        pack,
        name: full_name,
        slot: crate::actions::packs::scene_slot(&scene, &name),
        category: "scene",
        width,
        height,
        palette: artwork.palette(),
        pixels: artwork.pixels(),
        frames: artwork.frames(),
        holds: "0",
    })
    .await
}

async fn is_taken(pack: &Pack, name: &str) -> laravel::Result<bool> {
    pack.sprites().filter(Sprite::name.eq(name)).exists().await
}

pub async fn edit(Authenticated(user): Authenticated<User>, pack: Pack, sprite: Sprite) -> laravel::Result<Page> {
    user.authorize(PackPolicy::view, &pack).await?;
    laravel::abort_unless(sprite.pack_id == pack.id, 404)?;

    let editable = user.can(PackPolicy::update, &pack).await?;
    let glow_colours = pack.glow_colours.clone();
    let siblings: Vec<_> = pack
        .sprites()
        .order_by(Sprite::name.asc())
        .get()
        .await?
        .iter()
        .map(|sibling| json!({ "id": sibling.id, "name": sibling.name }))
        .collect();
    let pack = PackSummary::of(&pack, siblings.len() as u64, None);

    Ok(inertia::render(
        "Sprites/Edit",
        props! { pack, sprite, siblings, editable, glow_colours },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    mut sprite: Sprite,
    Valid(drawing): Valid<Drawing>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(sprite.pack_id == pack.id, 404)?;

    // The launcher decides how many frames its own sprites have and how long each is held.
    let slot = sprite.slot.as_deref().and_then(|key| Catalog::luma().slot(key));
    let frames = drawing.frames.unwrap_or(sprite.frames);
    if let Some(slot) = slot.filter(|slot| slot.frames != frames) {
        invalid!(frames => format!("The launcher shows this sprite in {} frames.", slot.frames));
    }

    let palette = drawing.palette.unwrap_or_default();
    let artwork = match Artwork::parse(sprite.width, sprite.height, frames, &palette, &drawing.pixels) {
        Ok(artwork) => artwork,
        Err(error) => invalid!(pixels => error.to_string()),
    };
    let holds = match (slot, drawing.holds) {
        (Some(slot), _) => slot.holds.clone(),
        (None, Some(holds)) => match artwork::parse_holds(frames, &holds) {
            Ok(holds) => holds,
            Err(error) => invalid!(holds => error.to_string()),
        },
        (None, None) if frames == sprite.frames => artwork::parse_holds(frames, &sprite.holds).unwrap_or_default(),
        (None, None) => Vec::new(),
    };
    let holds = if holds.len() == frames as usize {
        holds
    } else {
        vec![DEFAULT_HOLD; frames as usize]
    };

    update!(sprite {
        palette: artwork.palette(),
        pixels: artwork.pixels(),
        frames: artwork.frames(),
        holds: artwork::write_holds(&holds)
    })
    .await?;
    inertia::flash("toast", "Saved.")?;

    Ok(Redirect::back())
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    sprite: Sprite,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(sprite.pack_id == pack.id, 404)?;

    sprite.delete().await?;

    Ok(redirect!(packs::show, &pack))
}
