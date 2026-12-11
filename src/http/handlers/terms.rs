//! The contributor terms: what a creator agrees to before a pack is sent for review.

use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;

use crate::models::User;

/// The version of the terms in force; a creator who accepted an older one is asked again.
pub const CURRENT_VERSION: u32 = 1;

pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let accepted = user.terms_version == Some(CURRENT_VERSION);

    Ok(inertia::render(
        "Terms",
        props! { version => CURRENT_VERSION, accepted, accepted_at => user.terms_accepted_at },
    ))
}

pub async fn store(Authenticated(mut user): Authenticated<User>) -> laravel::Result<Redirect> {
    update!(user {
        terms_version: CURRENT_VERSION,
        terms_accepted_at: laravel::now(),
    })
    .await?;
    inertia::flash("toast", "Thank you.")?;

    Ok(Redirect::back())
}
