use laravel::auth::Auth;
use laravel::inertia::{self, Page, props};
use serde_json::json;

use crate::http::handlers::packs::PackSummary;
use crate::models::{PackStatus, User};

const RECENT: usize = 6;

/// The front door: the landing page for visitors, and their own work for people who are signed in.
#[laravel::auth::page(home)]
pub async fn show(auth: Auth<User>) -> laravel::Result<Page> {
    let Some(user) = auth.user().await? else {
        return Ok(about().await);
    };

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

/// What LUMA is, how artists join and where to leave feedback. Open to everyone.
pub async fn about() -> Page {
    inertia::render("Landing", props! {})
}

/// What the launcher and the studio read, keep and send. Open to everyone; the store links to it.
pub async fn privacy() -> Page {
    inertia::render("Privacy", props! {})
}
