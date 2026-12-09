use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::http::handlers::packs::{self, PackSummary};
use crate::models::{Pack, PackPolicy, Sprite, User};
use crate::support::artwork::{Artwork, MAX_SIDE, MIN_CUSTOM_SIDE};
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
}

#[laravel::input]
#[validate(authenticated)]
pub struct Drawing {
    #[validate(max_length(2048))]
    pub palette: Option<String>,
    #[validate(required, max_length(32768))]
    pub pixels: String,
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

    let sprite = match new.slot.as_deref() {
        Some(slot) => redesign(&pack, slot).await?,
        None => new_item(&pack, new).await?,
    };

    Ok(redirect!(edit, &pack, &sprite))
}

/// Adds a launcher sprite to the pack, starting from the launcher's own drawing.
async fn redesign(pack: &Pack, key: &str) -> laravel::Result<Sprite> {
    let catalog = Catalog::luma();
    let Some(slot) = catalog.slot(key) else {
        invalid!(slot => "The launcher has no such sprite.");
    };
    if is_taken(pack, &slot.key).await? {
        invalid!(slot => "This sprite is already in the pack.");
    }

    let artwork = catalog.artwork(slot);

    create!(Sprite {
        pack,
        name: slot.key.as_str(),
        slot: slot.key.as_str(),
        category: slot.category.as_str(),
        width: slot.width,
        height: slot.height,
        palette: artwork.palette(),
        pixels: artwork.pixels(),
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
        props! { pack, sprite, siblings, editable },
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

    let palette = drawing.palette.unwrap_or_default();
    let artwork = match Artwork::parse(sprite.width, sprite.height, &palette, &drawing.pixels) {
        Ok(artwork) => artwork,
        Err(error) => invalid!(pixels => error.to_string()),
    };

    update!(sprite {
        palette: artwork.palette(),
        pixels: artwork.pixels()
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
