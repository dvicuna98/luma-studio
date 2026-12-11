//! Which of a pack's colours stay bright at night, as lamps and windows do in the launcher.

use laravel::model::update;
use laravel::prelude::*;

use crate::models::{Pack, PackPolicy, User};
use crate::support::content_pack::glow_colours;

#[laravel::input]
#[validate(authenticated)]
pub struct Colours {
    /// `#rrggbb` separated by commas.
    #[validate(max_length(800))]
    pub glow_colours: Option<String>,
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut pack: Pack,
    Valid(colours): Valid<Colours>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;

    let glow = glow_colours(colours.glow_colours.as_deref().unwrap_or_default())
        .into_iter()
        .collect::<Vec<_>>()
        .join(",");
    update!(pack { glow_colours: glow }).await?;

    Ok(Redirect::back())
}
