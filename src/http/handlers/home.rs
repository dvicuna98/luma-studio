use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::packs::PackSummary;
use crate::models::{PackStatus, User};

const RECENT: usize = 6;

#[laravel::auth::page(home)]
pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let mut packs = PackSummary::all_of(&user).await?;
    let count = |status: PackStatus| packs.iter().filter(|pack| pack.status == status).count();
    let stats = json!({
        "packs": packs.len(),
        "sprites": packs.iter().map(|pack| pack.sprites).sum::<u64>(),
        "in_review": count(PackStatus::Submitted),
        "approved": count(PackStatus::Approved),
        "changes_requested": count(PackStatus::Rejected),
    });
    packs.truncate(RECENT);

    Ok(inertia::render(
        "Home",
        props! { packs, stats, limit => user.pack_limit() },
    ))
}
