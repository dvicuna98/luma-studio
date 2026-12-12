//! A pack's new things for the island's store, each with its drawings.

use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::actions::packs::item_slot;
use crate::http::handlers::pack_looks::{is_thing_key, names};
use crate::http::handlers::packs;
use crate::models::{Pack, PackItem, PackPolicy, Sprite, User};
use crate::support::artwork::Artwork;

/// The size of an item's drawing for `stage`: icons are the store's 16 pixels; the rest stand on a tile.
fn side(stage: &str, size: u32) -> u32 {
    if stage == "icon" { 16 } else { size }
}

#[laravel::input]
#[validate(authenticated)]
pub struct ItemForm {
    #[validate(required, max_length(24))]
    pub key: String,
    #[validate(required, max_length(24), not_regex(r"[<>]"))]
    pub name: String,
    #[validate(max_length(24), not_regex(r"[<>]"))]
    pub name_es: Option<String>,
    #[validate(required, one_of("crop", "tree", "decor", "animal"))]
    pub kind: String,
    #[validate(min_value(0), max_value(5000))]
    pub price: u32,
    #[validate(min_value(0), max_value(5000))]
    pub sell: u32,
    #[validate(min_value(0), max_value(100))]
    pub xp: u32,
    #[validate(min_value(1), max_value(30))]
    pub level: u32,
    #[validate(min_value(0), max_value(1440))]
    pub grow_minutes: u32,
    #[validate(min_value(0), max_value(1440))]
    pub regrow_minutes: u32,
    pub turns: bool,
    /// How many pixels the drawings that stand on the island are on each side; 16 to 48.
    pub size: Option<u32>,
}

fn check(form: &ItemForm) -> laravel::Result<()> {
    let grows = form.kind != "decor";
    if grows && form.grow_minutes == 0 {
        invalid!(grow_minutes => "Say how many minutes it takes to grow, from 1 to 1440.");
    }
    if matches!(form.kind.as_str(), "tree" | "animal") && form.regrow_minutes == 0 {
        invalid!(regrow_minutes => "Say how many minutes it takes to give again, from 1 to 1440.");
    }
    Ok(())
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    Valid(form): Valid<ItemForm>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;

    if !is_thing_key(&form.key) {
        invalid!(key => "Use 2 to 24 lower-case letters, numbers or hyphens, starting with a letter or number.");
    }
    if pack
        .items()
        .filter(PackItem::key.eq(form.key.as_str()))
        .exists()
        .await?
    {
        invalid!(key => "The pack already has a thing of this name.");
    }
    check(&form)?;
    let size = form.size.unwrap_or(32);
    if !(16..=48).contains(&size) {
        invalid!(size => "Things on the island are 16 to 48 pixels on each side.");
    }
    if pack.sprites().count().await? + 3 > Pack::SPRITE_LIMIT {
        invalid!(key => "This pack is full.");
    }

    let names = names(&form.name, form.name_es.as_deref());
    let item = create!(PackItem {
        pack: &pack,
        key: form.key,
        names,
        kind: form.kind,
        price: form.price,
        sell: form.sell,
        xp: form.xp,
        level: form.level,
        grow_minutes: form.grow_minutes,
        regrow_minutes: form.regrow_minutes,
        turns: form.turns,
    })
    .await?;

    for stage in PackItem::stages(&item.kind) {
        let side = side(stage, size);
        let artwork = Artwork::blank(side, side);
        create!(Sprite {
            pack: &pack,
            name: format!("{} {stage}", item.key),
            slot: item_slot(&item.key, stage),
            category: "item",
            width: side,
            height: side,
            palette: artwork.palette(),
            pixels: artwork.pixels(),
            frames: artwork.frames(),
            holds: "0",
        })
        .await?;
    }

    Ok(redirect!(packs::show, &pack))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    mut item: PackItem,
    Valid(form): Valid<ItemForm>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(item.pack_id == pack.id, 404)?;
    if form.kind != item.kind {
        invalid!(kind => "A thing keeps its kind; remove it and add it again as another kind.");
    }
    check(&form)?;

    let names = names(&form.name, form.name_es.as_deref());
    update!(item {
        names,
        price: form.price,
        sell: form.sell,
        xp: form.xp,
        level: form.level,
        grow_minutes: form.grow_minutes,
        regrow_minutes: form.regrow_minutes,
        turns: form.turns,
    })
    .await?;

    Ok(Redirect::back())
}

/// The thing goes, and with it its drawings.
pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    item: PackItem,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(item.pack_id == pack.id, 404)?;

    let prefix = format!("item:{}:", item.key);
    for sprite in pack.sprites().get().await? {
        if sprite.slot.as_deref().is_some_and(|slot| slot.starts_with(&prefix)) {
            sprite.delete().await?;
        }
    }
    item.delete().await?;

    Ok(redirect!(packs::show, &pack))
}
