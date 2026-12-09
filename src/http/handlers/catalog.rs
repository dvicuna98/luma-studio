use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Pack, User};

/// The launcher's sprites, with the user's packs a redesign can be started in.
pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let packs = user.packs().order_by(Pack::name.asc()).get().await?;
    let packs: Vec<_> = packs
        .iter()
        .filter(|pack| pack.is_open())
        .map(|pack| json!({ "id": pack.id, "name": pack.name }))
        .collect();

    Ok(inertia::render("Catalog", props! { packs }))
}
