mod support;

use app::actions::packs::{PackParts, luma_file, problems};
use app::models::{Pack, PackLandscape, PackPicture, User};
use app::support::luma_file::crc32;
use app::support::picture::base64_encode;
use laravel::http::client::Attachment;
use laravel::model::{create, update};
use laravel::testing::prelude::*;
use serde_json::json;

/// The first bytes of a PNG of this size: all the studio and LUMA read of a picture before it is shown.
fn png(width: u32, height: u32) -> Vec<u8> {
    let mut bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR".to_vec();
    bytes.extend(width.to_be_bytes());
    bytes.extend(height.to_be_bytes());
    bytes.extend([8, 6, 0, 0, 0, 0, 0, 0, 0]);
    bytes
}

async fn harbour(pack: &Pack, picture: &[u8]) -> laravel::Result<PackLandscape> {
    create!(PackLandscape {
        pack,
        key: "harbour",
        names: json!({ "en": "Harbour" }),
        moods: "time",
        picture: base64_encode(picture),
        map: base64_encode(&png(360, 540)),
    })
    .await
}

/// The files of an archive as LUMA meets them: read front to back from each file's own header,
/// never from the index at the end, with every checksum checked.
fn files_of(archive: &[u8]) -> Vec<(String, Vec<u8>)> {
    let number = |at: usize, bytes: usize| {
        archive[at..at + bytes]
            .iter()
            .rev()
            .fold(0usize, |sum, byte| sum << 8 | *byte as usize)
    };
    let mut files = Vec::new();
    let mut at = 0;
    while archive[at..].starts_with(b"PK\x03\x04") {
        assert_eq!(number(at + 6, 2), 0, "no flags: the sizes are ahead of the bytes");
        assert_eq!(number(at + 8, 2), 0, "stored as it is");
        let (size, name) = (number(at + 22, 4), number(at + 26, 2));
        assert_eq!(number(at + 18, 4), size);
        assert_eq!(number(at + 28, 2), 0, "no extra field");
        let starts = at + 30 + name;
        let bytes = archive[starts..starts + size].to_vec();
        assert_eq!(number(at + 14, 4), crc32(&bytes) as usize);
        files.push((String::from_utf8(archive[at + 30..starts].to_vec()).unwrap(), bytes));
        at = starts + size;
    }
    assert!(
        archive[at..].starts_with(b"PK\x01\x02"),
        "the index follows the last file"
    );
    files
}

#[laravel::test]
async fn whoever_made_a_pack_takes_it_as_a_luma_file_without_an_invitation(app: Application) -> laravel::Result<()> {
    let guest = User::factory().guest().create().await?;
    let pack = create!(Pack::factory() { user: &guest, name: "Sea Places" }).await?;
    harbour(&pack, &png(360, 540)).await?;

    app.get(format!("/packs/{}/luma", pack.id))
        .acting_as(&guest)
        .await
        .assert_download("sea-places.luma")
        .assert_header("content-type", "application/vnd.luma.pack");
    // The file LUMA's build tool makes an app from still asks for an invitation.
    app.get(format!("/packs/{}/export", pack.id))
        .acting_as(&guest)
        .await
        .assert_forbidden();
    app.get(format!("/packs/{}", pack.id))
        .acting_as(&guest)
        .await
        .assert_inertia()
        .equals("can.luma_file", true)
        .equals("can.export", false);

    Ok(())
}

#[laravel::test]
async fn nobody_else_takes_a_pack_as_a_file(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    harbour(&pack, &png(360, 540)).await?;
    let url = format!("/packs/{}/luma", pack.id);

    app.get(&url).acting_as(&stranger).await.assert_forbidden();
    app.get(&url).await.assert_redirect();

    Ok(())
}

#[laravel::test]
async fn the_file_holds_the_pack_first_then_its_theme_then_only_the_pictures_they_name(
    _app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut pack = create!(Pack::factory() { user: &user, name: "Sea Places" }).await?;
    harbour(&pack, &png(360, 540)).await?;
    for (path, width) in [
        ("pictures/dusk.webp", 0),
        ("pictures/unused.png", 64),
        ("pictures/wall.png", 1080),
    ] {
        let bytes = if width == 0 {
            b"RIFF\x1a\0\0\0WEBPVP8X\x0a\0\0\0\0\0\0\0\x37\x04\0\x5f\x09\0".to_vec()
        } else {
            png(width, 64)
        };
        create!(PackPicture {
            pack: &pack,
            path,
            content_type: "image/png",
            width: 1u32,
            height: 1u32,
            data: base64_encode(&bytes),
        })
        .await?;
    }
    let theme = r#"{"name":"Dusk","wallpaper":"pictures/dusk.webp","lookWallpapers":{"meadow":"pictures/wall.png"}}"#;
    update!(pack {
        theme: Some(theme.to_string())
    })
    .await?;

    let file = luma_file(&pack, &user, &PackParts::of(&pack).await?).expect("a pack LUMA takes");
    let files = files_of(&file);

    let names: Vec<&str> = files.iter().map(|(name, _)| name.as_str()).collect();
    assert_eq!(
        names,
        [
            "pack.json",
            "theme.json",
            "landscapes/harbour-map.png",
            "landscapes/harbour.png",
            "pictures/dusk.webp",
            "pictures/wall.png"
        ]
    );
    let inside: serde_json::Value = serde_json::from_slice(&files[0].1)?;
    assert_eq!(inside["format"], "luma-content-pack");
    assert_eq!(inside["id"], format!("sea-places-{}", pack.id));
    assert_eq!(inside["landscapes"][0]["picture"], "landscapes/harbour.png");
    assert!(String::from_utf8_lossy(&files[1].1).contains("\"name\":\"Dusk\""));
    assert_eq!(files[3].1, png(360, 540));
    assert_eq!(files[5].1, png(1080, 64));

    Ok(())
}

#[laravel::test]
async fn an_empty_pack_is_not_handed_out(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;

    app.get(format!("/packs/{}/luma", pack.id))
        .acting_as(&user)
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn a_pack_luma_would_refuse_stays_in_the_studio_with_the_reason(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    // A picture that is not one, and one that claims a canvas no phone could hold.
    for (bytes, reason) in [
        (b"not a picture".to_vec(), "not the PNG or WebP"),
        (png(60_000, 60_000), "4096 pixels"),
    ] {
        let pack = create!(Pack::factory() { user: &user }).await?;
        harbour(&pack, &bytes).await?;
        let refused = luma_file(&pack, &user, &PackParts::of(&pack).await?).expect_err("refused");
        assert!(refused.contains(reason), "{refused}");
        assert!(refused.contains("landscapes/harbour.png"), "{refused}");
        app.get(format!("/packs/{}/luma", pack.id))
            .acting_as(&user)
            .await
            .assert_unprocessable();
    }

    Ok(())
}

#[laravel::test]
async fn pictures_luma_would_turn_away_are_stopped_when_they_arrive_and_listed_if_already_there(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    harbour(&pack, &png(360, 540)).await?;
    let url = format!("/packs/{}/pictures", pack.id);

    // Larger than LUMA shows, and a name that is only marks: neither is kept.
    app.post(&url)
        .acting_as(&user)
        .attach("picture", Attachment::fake_image("huge.png", 4097, 8))
        .form([("name", "huge")])
        .await
        .assert_invalid(&["picture"]);
    app.post(&url)
        .acting_as(&user)
        .attach("picture", Attachment::fake_image("marks.png", 8, 8))
        .form([("name", "!!!")])
        .await
        .assert_invalid(&["name"]);
    assert_eq!(pack.pictures().count().await?, 0);
    assert!(problems(&pack, &PackParts::of(&pack).await?).is_empty());

    // One from before the limit keeps the pack in the studio, by name.
    create!(PackPicture {
        pack: &pack,
        path: "pictures/old.png",
        content_type: "image/png",
        width: 6000u32,
        height: 400u32,
        data: base64_encode(&png(6000, 400)),
    })
    .await?;
    let listed = problems(&pack, &PackParts::of(&pack).await?);
    assert_eq!(listed.len(), 1);
    assert!(
        listed[0].contains("pictures/old.png") && listed[0].contains("4096"),
        "{listed:?}"
    );
    app.get(format!("/packs/{}/luma", pack.id))
        .acting_as(&user)
        .await
        .assert_unprocessable();

    Ok(())
}
