use laravel::inertia::{self, Page, props};
use serde_json::json;

use crate::models::{Invite, Pack, PackStatus, Role, Sprite, User};

pub async fn show() -> laravel::Result<Page> {
    let stats = json!({
        "waiting": packs(PackStatus::Submitted).await?,
        "approved": packs(PackStatus::Approved).await?,
        "sent_back": packs(PackStatus::Rejected).await?,
        "drafts": packs(PackStatus::Draft).await?,
        "sprites": Sprite::query().count().await?,
        "invites": Invite::query().count().await?,
        "creators": people(Role::Creator).await?,
        "guests": people(Role::Guest).await?,
    });

    Ok(inertia::render("Admin/Overview", props! { stats }))
}

async fn packs(status: PackStatus) -> laravel::Result<u64> {
    Pack::query().filter(Pack::status.eq(status)).count().await
}

async fn people(role: Role) -> laravel::Result<u64> {
    User::query().filter(User::role.eq(role)).count().await
}
