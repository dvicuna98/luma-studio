use laravel::prelude::*;
use serde_json::{Value, json};

use crate::actions;
use crate::actions::packs::PackParts;
use crate::models::{Pack, PackPolicy, User};

/// The pack as the launcher would get it, for the playground to try in the browser with the launcher's own
/// engine. Unlike an export it is given while the pack still has problems, listed beside it, and it changes
/// nothing: the launcher's reader in the page says what a phone would refuse.
pub async fn show(Authenticated(user): Authenticated<User>, pack: Pack) -> laravel::Result<Json<Value>> {
    user.authorize(PackPolicy::view, &pack).await?;

    let parts = PackParts::of(&pack).await?;
    let author = User::find_or_fail(pack.user_id).await?;

    Ok(Json(json!({
        "export": actions::packs::export(&pack, &author, &parts),
        "problems": actions::packs::problems(&pack, &parts),
    })))
}
