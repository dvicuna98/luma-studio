//! The pictures a pack carries: wallpapers for its looks and theme, backdrops for its scenes.

use laravel::http::{Streamed, UploadedFile};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::packs;
use crate::models::{Pack, PackPicture, PackPolicy, User};
use crate::support::{luma_file, picture};

const MAX_PICTURES: u64 = 24;

#[laravel::input]
#[validate(authenticated)]
pub struct Upload {
    #[validate(required, image, max_kilobytes(4096))]
    pub picture: UploadedFile,
    /// The name the picture goes by inside the pack, without its folder or type.
    #[validate(required, max_length(40))]
    pub name: String,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    Valid(upload): Valid<Upload>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;

    if pack.pictures().count().await? >= MAX_PICTURES {
        invalid!(picture => "This pack holds as many pictures as it can.");
    }
    let bytes = upload.picture.bytes().await?;
    let Some(content_type) = picture::content_type(&bytes) else {
        invalid!(picture => "Use a PNG or WebP picture.");
    };
    let Some((width, height)) = picture::size(&bytes) else {
        invalid!(picture => "The picture cannot be read.");
    };
    let extension = if content_type == "image/png" { "png" } else { "webp" };
    let stem: String = upload
        .name
        .trim()
        .to_ascii_lowercase()
        .chars()
        .map(|letter| if letter.is_ascii_alphanumeric() { letter } else { '-' })
        .collect();
    let path = format!("pictures/{}.{extension}", stem.trim_matches('-'));
    if width > luma_file::MAX_SIDE || height > luma_file::MAX_SIDE {
        invalid!(picture => "Use a picture of at most 4096 pixels a side.");
    }
    if !luma_file::is_plain_path(&path) || bytes.len() > picture::MAX_BYTES {
        invalid!(name => "Name the picture with letters and numbers.");
    }
    if pack
        .pictures()
        .filter(PackPicture::path.eq(path.as_str()))
        .exists()
        .await?
    {
        invalid!(name => "The pack already has a picture of this name.");
    }

    create!(PackPicture {
        pack: &pack,
        path,
        content_type,
        width,
        height,
        data: picture::base64_encode(&bytes),
    })
    .await?;

    Ok(Redirect::back())
}

pub async fn show(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    picture: PackPicture,
) -> laravel::Result<Streamed> {
    user.authorize(PackPolicy::view, &pack).await?;
    laravel::abort_unless(picture.pack_id == pack.id, 404)?;

    let bytes = picture::base64_decode(&picture.data).unwrap_or_default();
    let content_type = picture.content_type.clone();

    Ok(Streamed::channel(async move |sender| {
        sender.send(bytes).await?;
        Ok(())
    })
    .content_type(content_type))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    picture: PackPicture,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(picture.pack_id == pack.id, 404)?;

    picture.delete().await?;

    Ok(redirect!(packs::show, &pack))
}
