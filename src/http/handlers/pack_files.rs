use laravel::http::Download;
use laravel::prelude::*;

use crate::actions;
use crate::actions::packs::PackParts;
use crate::models::{Pack, PackPolicy, User};

/// The type a `.luma` file is sent as, so a phone offers LUMA to open it.
const CONTENT_TYPE: &str = "application/vnd.luma.pack";

/// A pack as one `.luma` file, to pass along and bring into LUMA without an app or a store.
pub async fn show(Authenticated(user): Authenticated<User>, pack: Pack) -> laravel::Result<Download> {
    user.authorize(PackPolicy::luma_file, &pack).await?;

    let parts = PackParts::of(&pack).await?;
    if let Some(problem) = actions::packs::problems(&pack, &parts).into_iter().next() {
        return Err(laravel::abort_with(422, problem));
    }

    let pack = actions::packs::bring_up_to_date(pack).await?;
    let author = User::find_or_fail(pack.user_id).await?;
    let file =
        actions::packs::luma_file(&pack, &author, &parts).map_err(|problem| laravel::abort_with(422, problem))?;

    Ok(Download::new(file_name(&pack), file).content_type(CONTENT_TYPE))
}

/// Pack names are already limited to letters, digits, spaces, hyphens and underscores.
fn file_name(pack: &Pack) -> String {
    format!("{}.luma", pack.name.to_lowercase().replace(' ', "-"))
}
