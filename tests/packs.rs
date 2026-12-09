mod support;

use app::models::{Pack, PackStatus, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn users_see_only_their_own_packs(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(Pack::factory() { user: &user, name: "Mine" }).await?;
    Pack::factory().create().await?;

    app.get("/packs")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Packs/Index")
        .has_count("packs", 1)
        .equals("packs.0.name", "Mine");

    Ok(())
}

#[laravel::test]
async fn users_can_create_a_pack(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/packs")
        .acting_as(&user)
        .form([("name", "Autumn 2"), ("description", "Warm colours")])
        .await
        .assert_redirect();

    app.assert_database_has(
        "packs",
        json!({ "user_id": user.id, "name": "Autumn 2", "status": "draft" }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn names_that_carry_markup_are_refused(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    for name in ["<script>alert(1)</script>", "a\" onload=\"x", "../../etc"] {
        app.post("/packs")
            .acting_as(&user)
            .form([("name", name)])
            .await
            .assert_invalid(&["name"]);
    }
    app.post("/packs")
        .acting_as(&user)
        .form([("name", "Fine"), ("description", "<img src=x onerror=alert(1)>")])
        .await
        .assert_invalid(&["description"]);

    app.assert_database_count("packs", 0).await;

    Ok(())
}

#[laravel::test]
async fn guests_can_hold_a_single_pack(app: Application) -> laravel::Result<()> {
    let guest = User::factory().guest().create().await?;
    create!(Pack::factory() { user: &guest }).await?;

    app.post("/packs")
        .acting_as(&guest)
        .form([("name", "Second")])
        .await
        .assert_invalid(&["name"]);

    Ok(())
}

#[laravel::test]
async fn a_pack_page_lists_what_is_missing(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    support::redesign(&pack, "campfire0", 28, 28).await?;

    app.get(format!("/packs/{}", pack.id))
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Packs/Show")
        .has_count("sprites", 1)
        .has_count("problems", 1)
        .equals("can.submit", true);

    Ok(())
}

#[laravel::test]
async fn other_peoples_packs_are_off_limits(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = Pack::factory().create().await?;
    let url = format!("/packs/{}", pack.id);

    app.get(&url).acting_as(&user).await.assert_forbidden();
    app.put(&url)
        .acting_as(&user)
        .form([("name", "Stolen")])
        .await
        .assert_forbidden();
    app.delete(&url).acting_as(&user).await.assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn a_pack_under_review_cannot_change(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory().submitted() { user: &user }).await?;
    let url = format!("/packs/{}", pack.id);

    app.put(&url)
        .acting_as(&user)
        .form([("name", "Renamed")])
        .await
        .assert_forbidden();
    app.delete(&url).acting_as(&user).await.assert_forbidden();

    assert_eq!(Pack::find_or_fail(pack.id).await?.status, PackStatus::Submitted);

    Ok(())
}

#[laravel::test]
async fn owners_can_rename_and_delete_a_draft(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    let url = format!("/packs/{}", pack.id);

    app.put(&url)
        .acting_as(&user)
        .form([("name", "Winter")])
        .await
        .assert_redirect();
    assert_eq!(Pack::find_or_fail(pack.id).await?.name, "Winter");

    app.delete(&url).acting_as(&user).await.assert_redirect_to("/packs");
    app.assert_model_missing(&pack).await;

    Ok(())
}
