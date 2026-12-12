//! A pack's theme: the colours and shapes of the launcher, as LUMA's theme file writes them.

use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::Value;

use crate::actions::packs::theme_pictures;
use crate::models::{Pack, PackPicture, PackPolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct ThemeFile {
    /// The theme file; empty takes the theme away.
    #[validate(max_length(65536))]
    pub theme: Option<String>,
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut pack: Pack,
    Valid(file): Valid<ThemeFile>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;

    let theme = file
        .theme
        .map(|text| text.trim().to_string())
        .filter(|text| !text.is_empty());
    if let Some(text) = &theme {
        let Ok(json) = serde_json::from_str::<Value>(text) else {
            invalid!(theme => "The theme is not valid JSON.");
        };
        if !json.is_object() || json["format"].as_i64().is_some_and(|format| format > 1) {
            invalid!(theme => "This is not a theme file the launcher reads.");
        }
        if json["name"]
            .as_str()
            .is_none_or(|name| name.trim().is_empty() || name.chars().count() > 40 || name.contains(['<', '>']))
        {
            invalid!(theme => "Give the theme a name of up to 40 characters.");
        }
        for path in theme_pictures(text) {
            if !pack
                .pictures()
                .filter(PackPicture::path.eq(path.as_str()))
                .exists()
                .await?
            {
                invalid!(theme => format!("The theme names {path}, which the pack does not carry."));
            }
        }
    }

    update!(pack { theme }).await?;
    inertia::flash("toast", "Theme saved.")?;

    Ok(Redirect::back())
}
