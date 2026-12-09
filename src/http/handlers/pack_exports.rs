use laravel::http::Download;
use laravel::prelude::*;

use crate::actions;
use crate::models::{Pack, PackPolicy, Sprite, User};

pub async fn show(Authenticated(user): Authenticated<User>, pack: Pack) -> laravel::Result<Download> {
    user.authorize(PackPolicy::export, &pack).await?;

    let sprites = pack.sprites().order_by(Sprite::name.asc()).get().await?;
    if let Some(problem) = actions::packs::problems(&sprites).into_iter().next() {
        return Err(laravel::abort_with(422, problem));
    }

    let author = User::find_or_fail(pack.user_id).await?;
    let file = serde_json::to_string_pretty(&actions::packs::export(&pack, &author, &sprites))?;

    Ok(Download::new(file_name(&pack), file))
}

/// Pack names are already limited to letters, digits, spaces, hyphens and underscores.
fn file_name(pack: &Pack) -> String {
    format!("{}.luma-pack.json", pack.name.to_lowercase().replace(' ', "-"))
}
