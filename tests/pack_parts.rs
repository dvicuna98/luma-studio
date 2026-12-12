mod support;

use app::actions::packs::PackParts;
use app::models::{Pack, PackItem, PackLook, PackPicture, PackScene, PackStatus, Sprite, User};
use laravel::http::client::Attachment;
use laravel::model::create;
use laravel::testing::prelude::*;
use serde_json::json;

async fn pack_of(user: &User) -> laravel::Result<Pack> {
    create!(Pack::factory() { user }).await
}

#[laravel::test]
async fn a_look_is_named_coloured_and_dressed_in_a_wallpaper_the_pack_carries(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let url = format!("/packs/{}/looks", pack.id);

    app.post(&url)
        .acting_as(&user)
        .form([
            ("key", "autumn"),
            ("name", "Autumn"),
            ("name_es", "Otoño"),
            ("base", "meadow"),
            ("ground", "grass=#B8862E, grassEdge=#6e4a16"),
            ("wallpaper", "pictures/autumn.webp"),
        ])
        .await
        .assert_invalid(&["wallpaper"]);

    app.post(&url)
        .acting_as(&user)
        .form([
            ("key", "autumn"),
            ("name", "Autumn"),
            ("name_es", "Otoño"),
            ("base", "meadow"),
            ("ground", "grass=#B8862E, grassEdge=#6e4a16"),
        ])
        .await
        .assert_redirect();

    let look = pack.looks().first().await?.expect("the look was made");
    assert_eq!(look.names, json!({ "en": "Autumn", "es": "Otoño" }));
    assert_eq!(look.ground, json!({ "grass": "#b8862e", "grassEdge": "#6e4a16" }));

    for (key, ground) in [("snow", ""), ("Autumn Two", ""), ("winter", "sky=#000000")] {
        app.post(&url)
            .acting_as(&user)
            .form([("key", key), ("name", "X"), ("base", "snow"), ("ground", ground)])
            .await
            .assert_invalid(&[if ground.is_empty() { "key" } else { "ground" }]);
    }

    Ok(())
}

#[laravel::test]
async fn a_sprite_can_be_redrawn_for_one_look_and_goes_with_it(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let look = create!(PackLook {
        pack: &pack,
        key: "autumn",
        names: json!({ "en": "Autumn" })
    })
    .await?;
    let url = format!("/packs/{}/sprites", pack.id);

    app.post(&url)
        .acting_as(&user)
        .form([("slot", "tree"), ("look", "autumn")])
        .await
        .assert_redirect();
    app.post(&url)
        .acting_as(&user)
        .form([("slot", "tree"), ("look", "snow")])
        .await
        .assert_redirect();
    app.post(&url)
        .acting_as(&user)
        .form([("slot", "tree"), ("look", "spring")])
        .await
        .assert_invalid(&["look"]);

    let looks: Vec<Option<String>> = pack
        .sprites()
        .order_by(Sprite::name.asc())
        .get()
        .await?
        .into_iter()
        .map(|s| s.look)
        .collect();
    assert_eq!(looks, vec![Some("autumn".to_string()), Some("snow".to_string())]);

    app.delete(format!("/packs/{}/looks/{}", pack.id, look.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    assert_eq!(pack.sprites().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn a_new_thing_comes_with_blank_drawings_for_each_of_its_stages(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let url = format!("/packs/{}/items", pack.id);
    let lavender = [
        ("key", "lavender"),
        ("name", "Lavender"),
        ("kind", "crop"),
        ("price", "40"),
        ("sell", "14"),
        ("xp", "4"),
        ("level", "3"),
        ("grow_minutes", "30"),
        ("regrow_minutes", "0"),
        ("turns", "false"),
        ("size", "24"),
    ];

    app.post(&url).acting_as(&user).form(lavender).await.assert_redirect();
    app.post(&url)
        .acting_as(&user)
        .form(lavender)
        .await
        .assert_invalid(&["key"]);

    let slots: Vec<(String, u32)> = pack
        .sprites()
        .order_by(Sprite::name.asc())
        .get()
        .await?
        .into_iter()
        .map(|s| (s.slot.unwrap_or_default(), s.width))
        .collect();
    assert_eq!(
        slots,
        vec![
            ("item:lavender:growing".into(), 24),
            ("item:lavender:icon".into(), 16),
            ("item:lavender:ripe".into(), 24)
        ]
    );

    let problems = app::actions::packs::problems(&pack, &PackParts::of(&pack).await?);
    assert!(
        problems
            .iter()
            .any(|problem| problem.contains("\"lavender ripe\" is empty"))
    );

    let mut statue = lavender;
    statue[0] = ("key", "statue");
    statue[2] = ("kind", "tree");
    app.post(&url)
        .acting_as(&user)
        .form(statue)
        .await
        .assert_invalid(&["regrow_minutes"]);

    let item = pack.items().first().await?.expect("the thing was made");
    app.delete(format!("/packs/{}/items/{}", pack.id, item.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    assert_eq!(pack.sprites().count().await?, 0);
    assert!(pack.items().first().await?.is_none());

    Ok(())
}

#[laravel::test]
async fn a_scene_takes_a_backdrop_lights_and_actors(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    app.post(format!("/packs/{}/scenes", pack.id))
        .acting_as(&user)
        .form([("key", "cabin"), ("name", "Cabin")])
        .await
        .assert_redirect();
    let scene = pack.scenes().first().await?.expect("the scene was made");
    let url = format!("/packs/{}/scenes/{}", pack.id, scene.id);

    app.put(&url)
        .acting_as(&user)
        .form([
            ("name", "Cabin"),
            ("backdrop", "pictures/cabin.png"),
            ("art_top", "0"),
            ("rain", "false"),
        ])
        .await
        .assert_invalid(&["backdrop"]);

    app.post(format!("/packs/{}/pictures", pack.id))
        .acting_as(&user)
        .attach("picture", Attachment::fake_image("cabin.png", 216, 239))
        .form([("name", "cabin")])
        .await
        .assert_redirect();

    app.post(format!("/packs/{}/sprites", pack.id))
        .acting_as(&user)
        .form([("scene", "cabin"), ("name", "fire"), ("width", "12"), ("height", "14")])
        .await
        .assert_redirect();

    let lights = r##"[{"x":40,"y":60,"radius":48,"rgb":"#FFCC88","upward":0.5,"night":true}]"##;
    let actors = r##"[{"sprite":"fire","x":120,"y":90,"when":"night"}]"##;
    let window = r##"{"colours":["#9fd4ff"],"x":92,"y":20,"width":60,"height":62}"##;
    app.put(&url)
        .acting_as(&user)
        .form([
            ("name", "Cabin"),
            ("backdrop", "pictures/cabin.png"),
            ("art_top", "112"),
            ("art_height", "127"),
            ("glow", "#FFD27A"),
            ("window", window),
            ("lights", lights),
            ("actors", actors),
            ("rain", "true"),
        ])
        .await
        .assert_redirect();

    let scene = PackScene::find_or_fail(scene.id).await?;
    assert_eq!(scene.lights[0]["rgb"], "#ffcc88");
    assert_eq!(scene.actors[0]["when"], "night");
    assert_eq!(scene.glow, "#ffd27a");
    assert!(scene.rain);

    app.put(&url)
        .acting_as(&user)
        .form([
            ("name", "Cabin"),
            ("art_top", "0"),
            ("rain", "false"),
            ("actors", r#"[{"sprite":"fire","x":1,"y":1,"when":"full moon"}]"#),
        ])
        .await
        .assert_invalid(&["actors"]);
    app.put(&url)
        .acting_as(&user)
        .form([
            ("name", "Cabin"),
            ("art_top", "0"),
            ("rain", "false"),
            ("lights", "[nope"),
        ])
        .await
        .assert_invalid(&["lights"]);

    app.delete(&url).acting_as(&user).await.assert_redirect();
    assert_eq!(pack.sprites().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn pictures_are_png_or_webp_with_safe_names_and_shown_only_to_who_may_see_the_pack(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let url = format!("/packs/{}/pictures", pack.id);

    app.post(&url)
        .acting_as(&user)
        .attach("picture", Attachment::fake("cabin.png", 10))
        .form([("name", "cabin")])
        .await
        .assert_invalid(&["picture"]);
    app.post(&url)
        .acting_as(&user)
        .attach("picture", Attachment::fake_image("Autumn Sky!.png", 64, 32))
        .form([("name", "Autumn Sky!")])
        .await
        .assert_redirect();

    let picture = pack.pictures().first().await?.expect("the picture was kept");
    assert_eq!(
        (picture.path.as_str(), picture.width, picture.height),
        ("pictures/autumn-sky.png", 64, 32)
    );

    let shown = format!("/packs/{}/pictures/{}", pack.id, picture.id);
    app.get(&shown)
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_header("content-type", "image/png");
    app.get(&shown).acting_as(&stranger).await.assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn glowing_colours_are_kept_tidy(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;

    app.put(format!("/packs/{}/colours", pack.id))
        .acting_as(&user)
        .form([("glow_colours", "#FFD27A, nope, #ffd27a,#123456")])
        .await
        .assert_redirect();

    assert_eq!(Pack::find_or_fail(pack.id).await?.glow_colours, "#123456,#ffd27a");

    Ok(())
}

#[laravel::test]
async fn a_theme_is_a_named_theme_file_whose_pictures_the_pack_carries(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let url = format!("/packs/{}/theme", pack.id);

    app.put(&url)
        .acting_as(&user)
        .form([("theme", "{nope")])
        .await
        .assert_invalid(&["theme"]);
    app.put(&url)
        .acting_as(&user)
        .form([("theme", r#"{"format":2,"name":"Future"}"#)])
        .await
        .assert_invalid(&["theme"]);
    app.put(&url)
        .acting_as(&user)
        .form([("theme", r#"{"name":"Dusk","wallpaper":"pictures/dusk.webp"}"#)])
        .await
        .assert_invalid(&["theme"]);
    app.put(&url)
        .acting_as(&user)
        .form([("theme", r##"{"format":1,"name":"Dusk","light":{"accent":"#7A5CF0"}}"##)])
        .await
        .assert_redirect();

    assert!(
        Pack::find_or_fail(pack.id)
            .await?
            .theme
            .is_some_and(|theme| theme.contains("Dusk"))
    );

    Ok(())
}

#[laravel::test]
async fn the_owner_publishes_an_approved_pack_with_notes_and_can_take_it_back(app: Application) -> laravel::Result<()> {
    let owner = User::factory().admin().create().await?;
    let creator = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &creator, status: PackStatus::Approved }).await?;
    let url = format!("/packs/{}/publication", pack.id);

    app.post(&url)
        .acting_as(&creator)
        .form([("release_notes", "Autumn arrives.")])
        .await
        .assert_forbidden();
    app.post(&url)
        .acting_as(&owner)
        .form([("release_notes", "Autumn arrives.")])
        .await
        .assert_redirect();

    let published = Pack::find_or_fail(pack.id).await?;
    assert_eq!(published.status, PackStatus::Published);
    assert!(published.published_at.is_some());
    assert_eq!(published.release_notes.as_deref(), Some("Autumn arrives."));

    app.delete(&url).acting_as(&owner).await.assert_redirect();
    assert_eq!(Pack::find_or_fail(pack.id).await?.status, PackStatus::Approved);

    Ok(())
}

#[laravel::test]
async fn a_pack_is_sent_for_review_only_once_the_contributor_terms_are_accepted(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().without_terms().create().await?;
    let pack = pack_of(&user).await?;
    support::redesign(&pack, "house", 60, 66).await?;
    let url = format!("/packs/{}/submission", pack.id);

    app.post(&url).acting_as(&user).await.assert_redirect();
    assert_eq!(Pack::find_or_fail(pack.id).await?.status, PackStatus::Draft);

    app.get("/terms").acting_as(&user).await.assert_ok();
    app.post("/terms").acting_as(&user).await.assert_redirect();
    let user = User::find_or_fail(user.id).await?;
    app.post(&url).acting_as(&user).await.assert_redirect();
    assert_eq!(Pack::find_or_fail(pack.id).await?.status, PackStatus::Submitted);

    Ok(())
}

#[laravel::test]
async fn the_export_carries_looks_things_scenes_and_the_pictures_they_use(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    create!(PackLook {
        pack: &pack,
        key: "autumn",
        names: json!({ "en": "Autumn" }),
        wallpaper: "pictures/autumn.png"
    })
    .await?;
    create!(PackPicture {
        pack: &pack,
        path: "pictures/autumn.png",
        content_type: "image/png",
        width: 4u32,
        height: 4u32,
        data: "AAAA"
    })
    .await?;
    create!(PackPicture {
        pack: &pack,
        path: "pictures/unused.png",
        content_type: "image/png",
        width: 4u32,
        height: 4u32,
        data: "AAAA"
    })
    .await?;
    create!(PackItem {
        pack: &pack,
        key: "statue",
        names: json!({ "en": "Statue" }),
        kind: "decor",
        price: 300u32,
        sell: 0u32,
        xp: 2u32,
        level: 2u32,
        grow_minutes: 0u32,
        regrow_minutes: 0u32,
        turns: true,
    })
    .await?;

    let file = app::actions::packs::export(&pack, &user, &PackParts::of(&pack).await?);

    assert_eq!(file["pack"]["looks"][0]["wallpaper"], "pictures/autumn.png");
    assert_eq!(file["pack"]["items"][0]["kind"], "decor");
    assert_eq!(file["pack"]["items"][0]["turns"], true);
    assert!(file["files"].get("pictures/autumn.png").is_some());
    assert!(file["files"].get("pictures/unused.png").is_none());

    Ok(())
}
