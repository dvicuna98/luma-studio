mod support;

use app::actions::packs::PackParts;
use app::models::{Pack, Sprite, User};
use app::support::catalog::Catalog;
use laravel::model::{create, update};
use laravel::testing::prelude::*;

#[laravel::test]
async fn creators_download_their_pack_as_a_content_pack(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user, name: "Autumn Pack" }).await?;
    support::redesign(&pack, "house", 60, 66).await?;

    app.get(format!("/packs/{}/export", pack.id))
        .acting_as(&user)
        .await
        .assert_download("autumn-pack.lumapack.json")
        .assert_see("\"format\":\"luma-studio-export\"")
        .assert_see("\"format\":\"luma-content-pack\"")
        .assert_see("\"slot\":\"house\"");

    Ok(())
}

#[laravel::test]
async fn an_export_lists_every_frame_and_how_long_it_is_held(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    support::animation(&pack, "campfire", 28, 28, 2).await?;

    let file = app::actions::packs::export(&pack, &user, &PackParts::of(&pack).await?);
    let sprite = &file["pack"]["sprites"][0];

    assert_eq!(file["pack"]["version"], 1);
    assert_eq!(sprite["holds"], serde_json::json!([300, 300]));
    assert_eq!(sprite["frames"].as_array().map(Vec::len), Some(2));
    assert_eq!(sprite["frames"][0].as_str().map(str::len), Some(28 * 28 * 2));

    Ok(())
}

#[laravel::test]
async fn colours_the_launcher_has_keep_its_places_and_the_rest_become_the_packs_own(
    _app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user, glow_colours: "#ffd27a" }).await?;
    let launcher = Catalog::luma().palette()[5].clone();
    create!(Sprite {
        pack: &pack,
        name: "coin",
        slot: "coin",
        category: "hud",
        width: 11,
        height: 11,
        palette: format!("{launcher},#123456,#ffd27a"),
        pixels: format!("{}{}", "01".repeat(119), "0203"),
        frames: 1u32,
        holds: "0",
    })
    .await?;

    let file = app::actions::packs::export(&pack, &user, &PackParts::of(&pack).await?);
    let frame = file["pack"]["sprites"][0]["frames"][0]
        .as_str()
        .unwrap_or_default()
        .to_string();

    assert!(frame.starts_with("0606"));
    assert!(frame.ends_with("8081"));
    assert_eq!(
        file["pack"]["colours"],
        serde_json::json!([{ "rgb": "#123456", "glow": false }, { "rgb": "#ffd27a", "glow": true }])
    );

    Ok(())
}

#[laravel::test]
async fn a_pack_goes_by_its_name_and_number_inside_the_launcher(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user, name: "Autumn  Fair!" }).await?;

    assert_eq!(app::actions::packs::pack_id(&pack), format!("autumn-fair-{}", pack.id));

    Ok(())
}

#[laravel::test]
async fn an_export_stamps_the_catalog_of_today(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mut pack = create!(Pack::factory() { user: &user }).await?;
    update!(pack { catalog_version: 0u32 }).await?;
    support::redesign(&pack, "house", 60, 66).await?;

    app.get(format!("/packs/{}/export", pack.id))
        .acting_as(&user)
        .await
        .assert_ok();

    assert_eq!(
        Pack::find_or_fail(pack.id).await?.catalog_version,
        Catalog::luma().version()
    );

    Ok(())
}

#[laravel::test]
async fn too_many_colours_of_its_own_keep_a_pack_in_the_studio(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    let palette: Vec<String> = (0..60).map(|index| format!("#0000{index:02x}")).collect();
    let pixels: String = (1..=60).map(|value| format!("{value:02x}")).collect::<String>() + &"01".repeat(121 - 60);
    create!(Sprite {
        pack: &pack,
        name: "coin",
        slot: "coin",
        category: "hud",
        width: 11,
        height: 11,
        palette: palette.join(","),
        pixels,
        frames: 1u32,
        holds: "0",
    })
    .await?;

    let problems = app::actions::packs::problems(&pack, &PackParts::of(&pack).await?);
    assert!(problems.iter().any(|problem| problem.contains("a pack may bring 48")));

    app.get(format!("/packs/{}/export", pack.id))
        .acting_as(&user)
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn an_empty_pack_is_not_exported(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;

    app.get(format!("/packs/{}/export", pack.id))
        .acting_as(&user)
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn guests_and_strangers_cannot_export(app: Application) -> laravel::Result<()> {
    let guest = User::factory().guest().create().await?;
    let stranger = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &guest }).await?;
    support::redesign(&pack, "house", 60, 66).await?;
    let url = format!("/packs/{}/export", pack.id);

    app.get(&url).acting_as(&guest).await.assert_forbidden();
    app.get(&url).acting_as(&stranger).await.assert_forbidden();

    Ok(())
}
