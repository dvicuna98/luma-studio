mod support;

use app::models::{Pack, Sprite, User};
use laravel::model::create;
use laravel::testing::prelude::*;

async fn pack_of(user: &User) -> laravel::Result<Pack> {
    create!(Pack::factory() { user }).await
}

#[laravel::test]
async fn a_redesign_starts_from_the_launchers_drawing(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;

    app.post(format!("/packs/{}/sprites", pack.id))
        .acting_as(&user)
        .form([("slot", "house")])
        .await
        .assert_redirect();

    let sprite = Sprite::first_where(Sprite::pack_id.eq(pack.id))
        .await?
        .expect("the sprite exists");
    assert_eq!((sprite.width, sprite.height), (60, 66));
    assert_eq!(sprite.slot.as_deref(), Some("house"));
    assert!(!sprite.artwork().expect("a valid drawing").is_blank());

    Ok(())
}

#[laravel::test]
async fn a_launcher_sprite_goes_into_a_pack_once(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let url = format!("/packs/{}/sprites", pack.id);

    app.post(&url)
        .acting_as(&user)
        .form([("slot", "house")])
        .await
        .assert_redirect();
    app.post(&url)
        .acting_as(&user)
        .form([("slot", "house")])
        .await
        .assert_invalid(&["slot"]);
    app.post(&url)
        .acting_as(&user)
        .form([("slot", "spaceship")])
        .await
        .assert_invalid(&["slot"]);

    app.assert_database_count("sprites", 1).await;

    Ok(())
}

#[laravel::test]
async fn users_can_add_an_item_of_their_own(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;

    app.post(format!("/packs/{}/sprites", pack.id))
        .acting_as(&user)
        .form([
            ("name", "Lamp post"),
            ("category", "decor"),
            ("width", "12"),
            ("height", "24"),
        ])
        .await
        .assert_redirect();

    app.assert_database_has(
        "sprites",
        json!({ "pack_id": pack.id, "name": "Lamp post", "width": 12, "height": 24 }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn new_items_are_validated(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let url = format!("/packs/{}/sprites", pack.id);
    let item = |name: &'static str, category: &'static str, width: &'static str| {
        [
            ("name", name),
            ("category", category),
            ("width", width),
            ("height", "16"),
        ]
    };

    app.post(&url)
        .acting_as(&user)
        .form(item("<b>lamp</b>", "decor", "16"))
        .await
        .assert_invalid(&["name"]);
    app.post(&url)
        .acting_as(&user)
        .form(item("house", "decor", "16"))
        .await
        .assert_invalid(&["name"]);
    app.post(&url)
        .acting_as(&user)
        .form(item("Lamp", "weapons", "16"))
        .await
        .assert_invalid(&["category"]);
    app.post(&url)
        .acting_as(&user)
        .form(item("Lamp", "decor", "2"))
        .await
        .assert_invalid(&["width"]);
    app.post(&url)
        .acting_as(&user)
        .form(item("Lamp", "decor", "500"))
        .await
        .assert_invalid(&["width"]);

    app.assert_database_count("sprites", 0).await;

    Ok(())
}

#[laravel::test]
async fn a_drawing_is_saved_when_it_fits_the_sprite(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let sprite = create!(Sprite::factory() { pack: &pack }).await?;
    let url = format!("/packs/{}/sprites/{}", pack.id, sprite.id);

    app.put(&url)
        .acting_as(&user)
        .form([("palette", "#112233,#AABBCC"), ("pixels", "01020001")])
        .await
        .assert_redirect();

    let saved = Sprite::find_or_fail(sprite.id).await?;
    assert_eq!(saved.palette, "#112233,#aabbcc");
    assert_eq!(saved.pixels, "01020001");

    Ok(())
}

#[laravel::test]
async fn an_item_can_be_drawn_in_a_few_frames(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let sprite = create!(Sprite::factory() { pack: &pack }).await?;
    let url = format!("/packs/{}/sprites/{}", pack.id, sprite.id);

    app.put(&url)
        .acting_as(&user)
        .form([
            ("palette", "#112233"),
            ("pixels", "0101010100000001"),
            ("frames", "2"),
            ("holds", "200,400"),
        ])
        .await
        .assert_redirect();

    let saved = Sprite::find_or_fail(sprite.id).await?;
    assert_eq!((saved.frames, saved.holds.as_str()), (2, "200,400"));
    assert_eq!(saved.pixels, "0101010100000001");

    // Saving without saying how long frames are held keeps what was set.
    app.put(&url)
        .acting_as(&user)
        .form([("palette", "#112233"), ("pixels", "0101010101010101"), ("frames", "2")])
        .await
        .assert_redirect();
    assert_eq!(Sprite::find_or_fail(sprite.id).await?.holds, "200,400");

    for (pixels, frames, holds, field) in [
        ("01010101", "2", "200,400", "pixels"),
        ("0101010101010101", "2", "200", "holds"),
        ("0101010101010101", "2", "200,1", "holds"),
        ("01010101", "0", "0", "pixels"),
    ] {
        app.put(&url)
            .acting_as(&user)
            .form([
                ("palette", "#112233"),
                ("pixels", pixels),
                ("frames", frames),
                ("holds", holds),
            ])
            .await
            .assert_invalid(&[field]);
    }

    Ok(())
}

#[laravel::test]
async fn a_launcher_sprite_keeps_its_frames_and_their_pace(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;

    app.post(format!("/packs/{}/sprites", pack.id))
        .acting_as(&user)
        .form([("slot", "campfire")])
        .await
        .assert_redirect();

    let sprite = Sprite::first_where(Sprite::pack_id.eq(pack.id))
        .await?
        .expect("the sprite exists");
    assert_eq!((sprite.frames, sprite.holds.as_str()), (2, "320,320"));
    assert_eq!(sprite.artwork().expect("a valid drawing").blank_frame(), None);

    let url = format!("/packs/{}/sprites/{}", pack.id, sprite.id);
    let one_frame = "01".repeat(28 * 28);

    app.put(&url)
        .acting_as(&user)
        .form([("palette", "#112233"), ("pixels", one_frame.as_str()), ("frames", "1")])
        .await
        .assert_invalid(&["frames"]);
    app.put(&url)
        .acting_as(&user)
        .form([
            ("palette", "#112233"),
            ("pixels", one_frame.repeat(2).as_str()),
            ("frames", "2"),
            ("holds", "50,50"),
        ])
        .await
        .assert_redirect();

    let saved = Sprite::find_or_fail(sprite.id).await?;
    assert_eq!((saved.frames, saved.holds.as_str()), (2, "320,320"));

    Ok(())
}

#[laravel::test]
async fn a_drawing_of_the_wrong_size_or_shape_is_refused(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let sprite = create!(Sprite::factory() { pack: &pack }).await?;
    let url = format!("/packs/{}/sprites/{}", pack.id, sprite.id);

    for (palette, pixels) in [
        ("#112233", "0101"),
        ("#112233", "0101010101010101"),
        ("#112233", "01010102"),
        ("javascript:alert(1)", "01010101"),
        ("#112233", "<script>"),
    ] {
        app.put(&url)
            .acting_as(&user)
            .form([("palette", palette), ("pixels", pixels)])
            .await
            .assert_invalid(&["pixels"]);
    }

    assert_eq!(Sprite::find_or_fail(sprite.id).await?.pixels, "01010101");

    Ok(())
}

#[laravel::test]
async fn sprites_are_reached_only_through_their_own_pack(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let other = pack_of(&user).await?;
    let sprite = create!(Sprite::factory() { pack: &other }).await?;

    app.get(format!("/packs/{}/sprites/{}", pack.id, sprite.id))
        .acting_as(&user)
        .await
        .assert_not_found();

    Ok(())
}

#[laravel::test]
async fn nobody_else_can_draw_on_a_sprite(app: Application) -> laravel::Result<()> {
    let stranger = User::factory().create().await?;
    let sprite = Sprite::factory().create().await?;
    let url = format!("/packs/{}/sprites/{}", sprite.pack_id, sprite.id);

    app.get(&url).acting_as(&stranger).await.assert_forbidden();
    app.put(&url)
        .acting_as(&stranger)
        .form([("palette", "#112233"), ("pixels", "01010101")])
        .await
        .assert_forbidden();
    app.delete(&url).acting_as(&stranger).await.assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn sprites_of_a_pack_under_review_are_read_only(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = create!(Pack::factory().submitted() { user: &user }).await?;
    let sprite = create!(Sprite::factory() { pack: &pack }).await?;
    let url = format!("/packs/{}/sprites/{}", pack.id, sprite.id);

    app.get(&url)
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Sprites/Edit")
        .equals("editable", false);
    app.put(&url)
        .acting_as(&user)
        .form([("palette", "#112233"), ("pixels", "01010101")])
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn owners_can_remove_a_sprite(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let sprite = create!(Sprite::factory() { pack: &pack }).await?;

    app.delete(format!("/packs/{}/sprites/{}", pack.id, sprite.id))
        .acting_as(&user)
        .await
        .assert_redirect();

    app.assert_model_missing(&sprite).await;

    Ok(())
}
