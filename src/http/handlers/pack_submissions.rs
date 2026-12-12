//! Sending a pack to the owner for review, and taking it back.

use laravel::inertia;
use laravel::prelude::*;

use crate::actions;
use crate::actions::packs::PackParts;
use crate::http::handlers::packs;
use crate::models::{Pack, PackPolicy, User};

pub async fn store(Authenticated(user): Authenticated<User>, pack: Pack) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::submit, &pack).await?;

    if user.terms_version != Some(crate::http::handlers::terms::CURRENT_VERSION) {
        inertia::flash("error", "Accept the contributor terms before sending a pack.")?;
        return Ok(redirect!(packs::show, &pack));
    }

    let parts = PackParts::of(&pack).await?;
    if let Some(problem) = actions::packs::problems(&pack, &parts).into_iter().next() {
        inertia::flash("error", problem)?;
        return Ok(redirect!(packs::show, &pack));
    }

    let pack = actions::packs::bring_up_to_date(pack).await?;
    let pack = actions::packs::submit(pack).await?;
    inertia::flash("toast", "Sent for review.")?;

    Ok(redirect!(packs::show, &pack))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, pack: Pack) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::withdraw, &pack).await?;

    let pack = actions::packs::withdraw(pack).await?;

    Ok(redirect!(packs::show, &pack))
}
