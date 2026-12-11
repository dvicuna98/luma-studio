//! Handing an approved pack to players, with notes on what it brings, and taking it back.

use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;

use crate::http::handlers::packs;
use crate::models::{Pack, PackPolicy, PackStatus, User};

#[laravel::input]
#[validate(authenticated)]
pub struct Release {
    #[validate(max_length(2000), not_regex(r"[<>]"))]
    pub release_notes: Option<String>,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    mut pack: Pack,
    Valid(release): Valid<Release>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::publish, &pack).await?;

    update!(pack {
        status: PackStatus::Published,
        published_at: laravel::now(),
        release_notes: release.release_notes,
    })
    .await?;
    inertia::flash("toast", "Published.")?;

    Ok(redirect!(packs::show, &pack))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, mut pack: Pack) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::publish, &pack).await?;

    update!(pack {
        status: PackStatus::Approved,
        published_at: None::<Timestamp>,
    })
    .await?;

    Ok(redirect!(packs::show, &pack))
}
