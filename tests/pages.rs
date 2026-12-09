mod support;

use app::models::{Pack, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_home_page_sums_up_the_users_work(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let draft = create!(Pack::factory() { user: &user }).await?;
    create!(Pack::factory().submitted() { user: &user }).await?;
    Pack::factory().create().await?;
    support::redesign(&draft, "house", 60, 66).await?;

    app.get("/")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Home")
        .has_count("packs", 2)
        .equals("stats.packs", 2)
        .equals("stats.sprites", 1)
        .equals("stats.in_review", 1);

    Ok(())
}

#[laravel::test]
async fn packs_are_listed_with_a_few_of_their_drawings(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    for slot in ["bench", "chest", "crate", "heart", "star"] {
        support::redesign(&pack, slot, 4, 4).await?;
    }

    app.get("/packs")
        .acting_as(&user)
        .await
        .assert_inertia()
        .has_count("packs.0.covers", 4);

    Ok(())
}

#[laravel::test]
async fn the_catalog_offers_only_packs_that_can_still_change(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(Pack::factory() { user: &user, name: "Open" }).await?;
    create!(Pack::factory().submitted() { user: &user, name: "Locked" }).await?;

    app.get("/catalog")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Catalog")
        .has_count("packs", 1)
        .equals("packs.0.name", "Open");

    Ok(())
}

#[laravel::test]
async fn the_editor_lists_the_other_sprites_of_the_pack(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    let bench = support::redesign(&pack, "bench", 16, 11).await?;
    support::redesign(&pack, "chest", 11, 10).await?;

    app.get(format!("/packs/{}/sprites/{}", pack.id, bench.id))
        .acting_as(&user)
        .await
        .assert_inertia()
        .has_count("siblings", 2)
        .equals("siblings.1.name", "chest");

    Ok(())
}

#[laravel::test]
async fn signed_out_visitors_see_none_of_it(app: Application) {
    for path in ["/packs", "/catalog", "/guide", "/admin"] {
        app.get(path).await.assert_redirect_to("/login");
    }
}

#[laravel::test]
async fn the_overview_is_for_owners(app: Application) -> laravel::Result<()> {
    let creator = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;
    Pack::factory().submitted().create().await?;

    app.get("/admin").acting_as(&creator).await.assert_forbidden();
    app.get("/admin")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Admin/Overview")
        .equals("stats.waiting", 1)
        .equals("review_queue", 1);
    app.get("/guide")
        .acting_as(&creator)
        .await
        .assert_inertia()
        .component("Guide");

    Ok(())
}
