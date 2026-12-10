mod support;

use app::models::{Pack, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn creators_download_their_pack(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user, name: "Autumn Pack" }).await?;
    support::redesign(&pack, "house", 60, 66).await?;

    app.get(format!("/packs/{}/export", pack.id))
        .acting_as(&user)
        .await
        .assert_download("autumn-pack.luma-pack.json")
        .assert_see("\"format\": \"luma-studio-pack\"")
        .assert_see("\"slot\": \"house\"");

    Ok(())
}

#[laravel::test]
async fn an_export_lists_every_frame_and_how_long_it_is_held(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    let campfire = support::animation(&pack, "campfire", 28, 28, 2).await?;

    let file = app::actions::packs::export(&pack, &user, &[campfire]);
    let sprite = &file["sprites"][0];

    assert_eq!(file["version"], 2);
    assert_eq!(sprite["holds"], serde_json::json!([300, 300]));
    assert_eq!(sprite["frames"].as_array().map(Vec::len), Some(2));
    assert_eq!(sprite["frames"][0].as_str().map(str::len), Some(28 * 28 * 2));

    Ok(())
}

#[laravel::test]
async fn an_incomplete_pack_is_not_exported(app: Application) -> laravel::Result<()> {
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
