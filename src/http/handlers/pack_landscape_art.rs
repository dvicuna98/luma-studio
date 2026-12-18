//! A landscape's picture and its map, which says how far each of its pixels is and what it is.

use laravel::http::{Streamed, UploadedFile};
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::pack_landscapes::drawing;
use crate::models::{Pack, PackLandscape, PackPolicy, User};
use crate::support::picture;

#[laravel::input]
#[validate(authenticated)]
pub struct LandscapeArt {
    /// Left out when only the map changed.
    #[validate(image, max_kilobytes(2048))]
    pub picture: Option<UploadedFile>,
    #[validate(required, image, max_kilobytes(2048))]
    pub map: UploadedFile,
}

pub fn png(data: &str) -> Streamed {
    let bytes = picture::base64_decode(data).unwrap_or_default();

    Streamed::channel(async move |sender| {
        sender.send(bytes).await?;
        Ok(())
    })
    .content_type("image/png")
}

pub async fn picture(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    landscape: PackLandscape,
) -> laravel::Result<Streamed> {
    user.authorize(PackPolicy::view, &pack).await?;
    laravel::abort_unless(landscape.pack_id == pack.id, 404)?;

    Ok(png(&landscape.picture))
}

pub async fn map(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    landscape: PackLandscape,
) -> laravel::Result<Streamed> {
    user.authorize(PackPolicy::view, &pack).await?;
    laravel::abort_unless(landscape.pack_id == pack.id, 404)?;

    Ok(png(&landscape.map))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    mut landscape: PackLandscape,
    Valid(art): Valid<LandscapeArt>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(landscape.pack_id == pack.id, 404)?;

    let Some(map) = drawing(art.map).await? else {
        invalid!(map => "A landscape's map is a PNG of 360 by 540 pixels.");
    };
    if let Some(file) = art.picture {
        let Some(picture) = drawing(file).await? else {
            invalid!(picture => "A landscape is a PNG of 360 by 540 pixels.");
        };
        update!(landscape { picture, map }).await?;
    } else {
        update!(landscape { map }).await?;
    }

    Ok(Redirect::back())
}
