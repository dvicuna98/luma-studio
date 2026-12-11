use laravel::http::Download;
use laravel::prelude::*;

use crate::actions;
use crate::actions::packs::PackParts;
use crate::models::{Pack, PackPolicy, User};

pub async fn show(Authenticated(user): Authenticated<User>, pack: Pack) -> laravel::Result<Download> {
    user.authorize(PackPolicy::export, &pack).await?;

    let parts = PackParts::of(&pack).await?;
    if let Some(problem) = actions::packs::problems(&pack, &parts).into_iter().next() {
        return Err(laravel::abort_with(422, problem));
    }

    let pack = actions::packs::bring_up_to_date(pack).await?;
    let author = User::find_or_fail(pack.user_id).await?;
    let file = serde_json::to_string(&actions::packs::export(&pack, &author, &parts))?;

    Ok(Download::new(file_name(&pack), file))
}

/// Pack names are already limited to letters, digits, spaces, hyphens and underscores.
fn file_name(pack: &Pack) -> String {
    format!("{}.lumapack.json", pack.name.to_lowercase().replace(' ', "-"))
}
