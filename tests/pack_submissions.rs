mod support;

use app::models::{Pack, PackStatus, Sprite, User};
use laravel::model::create;
use laravel::testing::prelude::*;

async fn status_of(pack: &Pack) -> laravel::Result<PackStatus> {
    Ok(Pack::find_or_fail(pack.id).await?.status)
}

#[laravel::test]
async fn a_complete_pack_is_sent_for_review(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    support::redesign(&pack, "house", 60, 66).await?;

    app.post(format!("/packs/{}/submission", pack.id))
        .acting_as(&user)
        .await
        .assert_redirect();

    assert_eq!(status_of(&pack).await?, PackStatus::Submitted);

    Ok(())
}

#[laravel::test]
async fn a_pack_with_nothing_in_it_stays_a_draft(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;

    app.post(format!("/packs/{}/submission", pack.id))
        .acting_as(&user)
        .await
        .assert_redirect();

    assert_eq!(status_of(&pack).await?, PackStatus::Draft);

    Ok(())
}

#[laravel::test]
async fn an_empty_sprite_keeps_the_pack_a_draft(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    create!(Sprite::factory().blank() { pack: &pack }).await?;

    app.post(format!("/packs/{}/submission", pack.id))
        .acting_as(&user)
        .await
        .assert_redirect();

    assert_eq!(status_of(&pack).await?, PackStatus::Draft);

    Ok(())
}

#[laravel::test]
async fn a_sprite_missing_frames_keeps_the_pack_a_draft(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    let url = format!("/packs/{}/submission", pack.id);
    let still = support::redesign(&pack, "campfire", 28, 28).await?;

    app.post(&url).acting_as(&user).await.assert_redirect();
    assert_eq!(status_of(&pack).await?, PackStatus::Draft);

    still.delete().await?;
    support::animation(&pack, "campfire", 28, 28, 2).await?;

    app.post(&url).acting_as(&user).await.assert_redirect();
    assert_eq!(status_of(&pack).await?, PackStatus::Submitted);

    Ok(())
}

#[laravel::test]
async fn a_sprite_the_launcher_dropped_keeps_the_pack_a_draft(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    support::redesign(&pack, "campfire0", 28, 28).await?;

    app.post(format!("/packs/{}/submission", pack.id))
        .acting_as(&user)
        .await
        .assert_redirect();

    assert_eq!(status_of(&pack).await?, PackStatus::Draft);

    Ok(())
}

#[laravel::test]
async fn a_sprite_of_the_wrong_size_keeps_the_pack_a_draft(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    support::redesign(&pack, "house", 10, 10).await?;

    app.post(format!("/packs/{}/submission", pack.id))
        .acting_as(&user)
        .await
        .assert_redirect();

    assert_eq!(status_of(&pack).await?, PackStatus::Draft);

    Ok(())
}

#[laravel::test]
async fn sprites_that_go_together_must_all_be_there(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &user }).await?;
    let url = format!("/packs/{}/submission", pack.id);
    support::animation(&pack, "tree", 50, 60, 2).await?;

    app.post(&url).acting_as(&user).await.assert_redirect();
    assert_eq!(status_of(&pack).await?, PackStatus::Draft);

    support::animation(&pack, "treeWithFruit", 50, 60, 2).await?;

    app.post(&url).acting_as(&user).await.assert_redirect();
    assert_eq!(status_of(&pack).await?, PackStatus::Submitted);

    Ok(())
}

#[laravel::test]
async fn guests_cannot_send_a_pack_for_review(app: Application) -> laravel::Result<()> {
    let guest = User::factory().guest().create().await?;
    let pack = create!(Pack::factory() { user: &guest }).await?;
    support::redesign(&pack, "house", 60, 66).await?;

    app.post(format!("/packs/{}/submission", pack.id))
        .acting_as(&guest)
        .await
        .assert_forbidden();

    assert_eq!(status_of(&pack).await?, PackStatus::Draft);

    Ok(())
}

#[laravel::test]
async fn a_submission_can_be_taken_back(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory().submitted() { user: &user }).await?;

    app.delete(format!("/packs/{}/submission", pack.id))
        .acting_as(&user)
        .await
        .assert_redirect();

    assert_eq!(status_of(&pack).await?, PackStatus::Draft);

    Ok(())
}
