mod support;

use app::models::{Pack, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_playground_gets_the_pack_as_the_launcher_would(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    support::redesign(&pack, "house", 60, 66).await?;

    app.get(format!("/packs/{}/playground", pack.id))
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_see("\"format\":\"luma-content-pack\"")
        .assert_see("\"slot\":\"house\"")
        .assert_see("\"problems\":[]");

    Ok(())
}

#[laravel::test]
async fn the_playground_gets_a_pack_that_cannot_be_exported_yet_with_its_problems(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().without_terms().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;

    app.get(format!("/packs/{}/playground", pack.id))
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_see("The pack has nothing in it yet.");

    Ok(())
}

#[laravel::test]
async fn only_the_creator_and_the_admins_try_a_pack(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;

    app.get(format!("/packs/{}/playground", pack.id))
        .acting_as(&stranger)
        .await
        .assert_forbidden();
    app.get(format!("/packs/{}/playground", pack.id))
        .acting_as(&admin)
        .await
        .assert_ok();

    Ok(())
}

#[laravel::test]
async fn trying_a_pack_changes_nothing(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    let before = Pack::find_or_fail(pack.id).await?.updated_at;

    app.get(format!("/packs/{}/playground", pack.id))
        .acting_as(&user)
        .await
        .assert_ok();

    assert_eq!(Pack::find_or_fail(pack.id).await?.updated_at, before);

    Ok(())
}
