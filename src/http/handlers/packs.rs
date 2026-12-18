use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::invalid;
use serde::Serialize;
use serde_json::json;

use crate::actions;
use crate::models::{Pack, PackPolicy, PackStatus, Sprite, User};
use crate::support::item_name;

const NAME_RULES: &str =
    "Use 2 to 32 letters, numbers, spaces, hyphens or underscores, starting with a letter or number.";

#[laravel::input]
#[validate(authenticated)]
pub struct PackDetails {
    #[validate(required, max_length(32))]
    pub name: String,
    #[validate(max_length(200), not_regex(r"[<>]"))]
    pub description: Option<String>,
    /// Who made what, one line each, shown with the pack in the launcher.
    #[validate(max_length(1200), not_regex(r"[<>]"))]
    pub credits: Option<String>,
}

/// A pack as lists show it, without its drawings.
#[derive(Serialize)]
pub struct PackSummary {
    pub id: u64,
    pub name: String,
    pub description: Option<String>,
    pub status: PackStatus,
    pub review_note: Option<String>,
    pub sprites: u64,
    pub author: Option<String>,
    pub updated_at: Timestamp,
    pub submitted_at: Option<Timestamp>,
    /// A few of the pack's drawings, to recognise it by.
    pub covers: Vec<Cover>,
}

/// A drawing shown as a picture of its pack.
#[derive(Serialize)]
pub struct Cover {
    pub width: u32,
    pub height: u32,
    pub palette: String,
    pub pixels: String,
    pub frames: u32,
    pub holds: String,
}

impl PackSummary {
    const COVERS: u64 = 4;

    pub fn of(pack: &Pack, sprites: u64, author: Option<&User>) -> Self {
        Self {
            id: pack.id,
            name: pack.name.clone(),
            description: pack.description.clone(),
            status: pack.status,
            review_note: pack.review_note.clone(),
            sprites,
            author: author.map(|author| author.name.clone()),
            updated_at: pack.updated_at,
            submitted_at: pack.submitted_at,
            covers: Vec::new(),
        }
    }

    /// The user's packs, newest first, each with its covers.
    pub async fn all_of(user: &User) -> laravel::Result<Vec<Self>> {
        let packs = user
            .packs()
            .with_count(Pack::sprites)
            .order_by(Pack::updated_at.desc())
            .order_by(Pack::id.desc())
            .get()
            .await?;
        let mut summaries = Vec::with_capacity(packs.len());

        // One small query per pack keeps whole packs of drawings out of memory; accounts hold few packs...
        for pack in &packs {
            let sprites = pack
                .sprites()
                .order_by(Sprite::id.asc())
                .limit(Self::COVERS)
                .get()
                .await?;
            let mut summary = Self::of(pack, pack.sprites.count(), None);
            summary.covers = sprites.into_iter().map(Cover::of).collect();
            summaries.push(summary);
        }

        Ok(summaries)
    }
}

/// What a pack holds besides its drawings, as its pages show it.
#[derive(Serialize)]
pub struct PackContent {
    pub looks: Vec<crate::models::PackLook>,
    pub items: Vec<crate::models::PackItem>,
    pub scenes: Vec<crate::models::PackScene>,
    pub landscapes: Vec<crate::models::PackLandscape>,
    pub thoughts: Vec<crate::models::PackThought>,
    pub pictures: Vec<crate::models::PackPicture>,
    pub theme: Option<String>,
    pub glow_colours: String,
    pub credits: Option<String>,
    pub release_notes: Option<String>,
    pub published_at: Option<Timestamp>,
    /// The catalog version the pack is drawn for, and the launcher's of today.
    pub catalog_version: u32,
    pub current_catalog: u32,
}

impl PackContent {
    pub fn of(pack: &Pack, parts: &actions::packs::PackParts) -> Self {
        Self {
            looks: parts.looks.clone(),
            items: parts.items.clone(),
            scenes: parts.scenes.clone(),
            landscapes: parts.landscapes.clone(),
            thoughts: parts.thoughts.clone(),
            pictures: parts.pictures.clone(),
            theme: pack.theme.clone(),
            glow_colours: pack.glow_colours.clone(),
            credits: pack.credits.clone(),
            release_notes: pack.release_notes.clone(),
            published_at: pack.published_at,
            catalog_version: pack.catalog_version,
            current_catalog: crate::support::catalog::Catalog::luma().version(),
        }
    }
}

impl Cover {
    fn of(sprite: Sprite) -> Self {
        Self {
            width: sprite.width,
            height: sprite.height,
            palette: sprite.palette,
            pixels: sprite.pixels,
            frames: sprite.frames,
            holds: sprite.holds,
        }
    }
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let packs = PackSummary::all_of(&user).await?;

    Ok(inertia::render(
        "Packs/Index",
        props! { packs, limit => user.pack_limit() },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(details): Valid<PackDetails>,
) -> laravel::Result<Redirect> {
    ensure_safe_name(&details.name)?;

    if user.packs().count().await? >= user.pack_limit() {
        invalid!(name => "You have reached the number of packs your account can hold.");
    }

    let pack = create!(Pack {
        user: &user,
        name: details.name,
        description: details.description
    })
    .await?;

    Ok(redirect!(show, &pack))
}

pub async fn show(Authenticated(user): Authenticated<User>, pack: Pack) -> laravel::Result<Page> {
    user.authorize(PackPolicy::view, &pack).await?;

    let parts = actions::packs::PackParts::of(&pack).await?;
    let problems = actions::packs::problems(&pack, &parts);
    let can = json!({
        "update": user.can(PackPolicy::update, &pack).await?,
        "delete": user.can(PackPolicy::delete, &pack).await?,
        "export": user.can(PackPolicy::export, &pack).await?,
        "luma_file": user.can(PackPolicy::luma_file, &pack).await?,
        "submit": user.can(PackPolicy::submit, &pack).await?,
        "withdraw": user.can(PackPolicy::withdraw, &pack).await?,
        "publish": user.can(PackPolicy::publish, &pack).await?,
    });
    let summary = PackSummary::of(&pack, parts.sprites.len() as u64, None);
    let content = PackContent::of(&pack, &parts);
    let sprites = parts.sprites;
    let terms_accepted = user.terms_version == Some(crate::http::handlers::terms::CURRENT_VERSION);

    Ok(inertia::render(
        "Packs/Show",
        props! { pack => summary, sprites, problems, can, content, terms_accepted },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut pack: Pack,
    Valid(details): Valid<PackDetails>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    ensure_safe_name(&details.name)?;

    update!(pack {
        name: details.name,
        description: details.description,
        credits: details.credits
    })
    .await?;

    Ok(redirect!(show, &pack))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, pack: Pack) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::delete, &pack).await?;

    pack.delete().await?;

    Ok(redirect!(index))
}

fn ensure_safe_name(name: &str) -> laravel::Result<()> {
    if !item_name::is_safe(name) {
        invalid!(name => NAME_RULES);
    }

    Ok(())
}
