//! A landscape's other hour: the same place by night where it was painted by day, or by day where it was not,
//! with a picture, a map and an air of its own. Left out, the launcher shows the landscape alike at any hour.

use laravel::http::{Streamed, UploadedFile};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::pack_landscape_art::png;
use crate::http::handlers::pack_landscapes::{Air, drawing};
use crate::models::{Pack, PackLandscape, PackLandscapeHour, PackPolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct HourArt {
    /// Left out when only the map changed.
    #[validate(image, max_kilobytes(2048))]
    pub picture: Option<UploadedFile>,
    #[validate(required, image, max_kilobytes(2048))]
    pub map: UploadedFile,
}

#[laravel::input]
#[validate(authenticated)]
pub struct HourForm {
    #[validate(max_length(400))]
    pub moon: Option<String>,
    #[validate(max_length(200))]
    pub lamp: Option<String>,
    #[validate(required, max_length(7))]
    pub mist_rgb: String,
    #[validate(min_value(0), max_value(200))]
    pub mist_percent: u32,
    #[validate(min_value(0), max_value(6))]
    pub leaves: u32,
}

/// The other hour of a landscape of this pack; not found where it has none.
async fn hour_of(pack: &Pack, landscape: &PackLandscape) -> laravel::Result<PackLandscapeHour> {
    laravel::abort_unless(landscape.pack_id == pack.id, 404)?;

    landscape.other().first_or_fail().await
}

/// Adds the other hour, or changes its picture and map once it is there.
pub async fn store(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    landscape: PackLandscape,
    Valid(art): Valid<HourArt>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(landscape.pack_id == pack.id, 404)?;

    let Some(map) = drawing(art.map).await? else {
        invalid!(map => "A landscape's map is a PNG of 360 by 540 pixels.");
    };
    let picture = match art.picture {
        Some(file) => match drawing(file).await? {
            Some(picture) => Some(picture),
            None => invalid!(picture => "A landscape is a PNG of 360 by 540 pixels."),
        },
        None => None,
    };

    match (landscape.other().first().await?, picture) {
        (Some(mut hour), Some(picture)) => update!(hour { picture, map }).await?,
        (Some(mut hour), None) => update!(hour { map }).await?,
        (None, Some(picture)) => {
            create!(PackLandscapeHour {
                pack_landscape: &landscape,
                picture,
                map,
            })
            .await?;
        }
        (None, None) => invalid!(picture => "A landscape is a PNG of 360 by 540 pixels."),
    }

    Ok(Redirect::back())
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    landscape: PackLandscape,
    Valid(form): Valid<HourForm>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    let mut hour = hour_of(&pack, &landscape).await?;
    let air = Air::of(form.moon.as_deref(), form.lamp.as_deref(), &form.mist_rgb)?;

    update!(hour {
        moon: air.moon,
        lamp: air.lamp,
        mist_rgb: air.mist_rgb,
        mist_percent: form.mist_percent,
        leaves: form.leaves,
    })
    .await?;

    Ok(Redirect::back())
}

/// The landscape stays, the same at any hour again.
pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    landscape: PackLandscape,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    hour_of(&pack, &landscape).await?.delete().await?;

    Ok(Redirect::back())
}

pub async fn picture(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    landscape: PackLandscape,
) -> laravel::Result<Streamed> {
    user.authorize(PackPolicy::view, &pack).await?;

    Ok(png(&hour_of(&pack, &landscape).await?.picture))
}

pub async fn map(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    landscape: PackLandscape,
) -> laravel::Result<Streamed> {
    user.authorize(PackPolicy::view, &pack).await?;

    Ok(png(&hour_of(&pack, &landscape).await?.map))
}
