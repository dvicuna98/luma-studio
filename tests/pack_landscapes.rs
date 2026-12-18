mod support;

use app::actions::packs::{PackParts, export, problems};
use app::models::{Pack, PackLandscape, PackLandscapeHour, PackStatus, PackThought, User};
use laravel::http::client::Attachment;
use laravel::model::{create, update};
use laravel::testing::prelude::*;
use serde_json::json;

async fn pack_of(user: &User) -> laravel::Result<Pack> {
    create!(Pack::factory() { user }).await
}

async fn landscape_of(pack: &Pack, key: &str) -> laravel::Result<PackLandscape> {
    create!(PackLandscape {
        pack,
        key,
        names: json!({ "en": "Harbour" }),
        picture: "cGljdHVyZQ==",
        map: "bWFw",
    })
    .await
}

#[laravel::test]
async fn a_landscape_is_made_from_a_picture_and_its_map(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let url = format!("/packs/{}/landscapes", pack.id);

    app.post(&url)
        .acting_as(&user)
        .attach("picture", Attachment::fake_image("harbour.png", 360, 541))
        .attach("map", Attachment::fake_image("map.png", 360, 540))
        .form([("key", "harbour"), ("name", "Harbour")])
        .await
        .assert_invalid(&["picture"]);
    app.post(&url)
        .acting_as(&user)
        .attach("picture", Attachment::fake_image("harbour.png", 360, 540))
        .attach("map", Attachment::fake_image("map.png", 64, 64))
        .form([("key", "harbour"), ("name", "Harbour")])
        .await
        .assert_invalid(&["map"]);
    app.post(&url)
        .acting_as(&user)
        .attach("picture", Attachment::fake_image("harbour.png", 360, 540))
        .attach("map", Attachment::fake_image("map.png", 360, 540))
        .form([
            ("key", "harbour"),
            ("by_day", "1"),
            ("name", "Harbour"),
            ("name_es", "Puerto"),
        ])
        .await
        .assert_redirect();

    let landscape = pack.landscapes().first().await?.expect("the landscape was made");
    assert_eq!(landscape.names, json!({ "en": "Harbour", "es": "Puerto" }));
    assert!(landscape.by_day);
    assert_eq!((landscape.mist_rgb.as_str(), landscape.mist_percent), ("#8a94b8", 100));

    app.post(&url)
        .acting_as(&user)
        .attach("picture", Attachment::fake_image("harbour.png", 360, 540))
        .attach("map", Attachment::fake_image("map.png", 360, 540))
        .form([("key", "harbour"), ("name", "Harbour")])
        .await
        .assert_invalid(&["key"]);

    let page = format!("{url}/{}", landscape.id);
    app.get(&page).acting_as(&user).await.assert_ok();
    for layer in ["picture", "map"] {
        app.get(format!("{page}/{layer}"))
            .acting_as(&user)
            .await
            .assert_ok()
            .assert_header("content-type", "image/png");
    }

    Ok(())
}

#[laravel::test]
async fn a_landscape_keeps_its_moods_moon_lamp_and_mist(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let mut landscape = landscape_of(&pack, "harbour").await?;
    let url = format!("/packs/{}/landscapes/{}", pack.id, landscape.id);
    let form = |changes: &[(&'static str, &'static str)]| {
        let mut fields = vec![
            ("name", "Harbour"),
            ("moods", "time,longing"),
            ("by_day", "1"),
            (
                "moon",
                r#"{"style":"amber","high":{"x":290,"y":80},"low":{"x":222,"y":250},"more":1}"#,
            ),
            ("lamp", r#"{"x":214,"y":377}"#),
            ("mist_rgb", "#6A59AD"),
            ("mist_percent", "140"),
            ("leaves", "3"),
        ];
        for (name, value) in changes {
            fields.retain(|(field, _)| field != name);
            fields.push((name, value));
        }
        fields
    };

    app.put(&url).acting_as(&user).form(form(&[])).await.assert_redirect();
    landscape.refresh().await?;
    assert_eq!(landscape.moods, "longing,time");
    assert!(landscape.by_day);
    assert_eq!(
        landscape.moon,
        Some(json!({ "style": "amber", "high": { "x": 290, "y": 80 }, "low": { "x": 222, "y": 250 } }))
    );
    assert_eq!(landscape.lamp, Some(json!({ "x": 214, "y": 377 })));
    assert_eq!(
        (landscape.mist_rgb.as_str(), landscape.mist_percent, landscape.leaves),
        ("#6a59ad", 140, 3)
    );

    for (field, value) in [
        ("moods", "sadness"),
        ("moon", r#"{"style":"green","high":{"x":1,"y":1},"low":{"x":1,"y":1}}"#),
        ("moon", r#"{"style":"amber","high":{"x":1,"y":1}}"#),
        ("lamp", r#"{"x":360,"y":10}"#),
        ("mist_rgb", "blue"),
        ("mist_percent", "201"),
        ("leaves", "7"),
    ] {
        app.put(&url)
            .acting_as(&user)
            .form(form(&[(field, value)]))
            .await
            .assert_invalid(&[field]);
    }

    app.put(&url)
        .acting_as(&user)
        .form(form(&[("moon", ""), ("lamp", "")]))
        .await
        .assert_redirect();
    landscape.refresh().await?;
    assert_eq!((landscape.moon, landscape.lamp), (None, None));

    Ok(())
}

#[laravel::test]
async fn the_map_changes_alone_or_with_the_picture(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let mut landscape = landscape_of(&pack, "harbour").await?;
    let url = format!("/packs/{}/landscapes/{}/art", pack.id, landscape.id);

    app.post(&url)
        .acting_as(&user)
        .attach("map", Attachment::fake_image("map.png", 360, 540))
        .await
        .assert_redirect();
    landscape.refresh().await?;
    assert_eq!(landscape.picture, "cGljdHVyZQ==");
    assert_ne!(landscape.map, "bWFw");

    app.post(&url)
        .acting_as(&user)
        .attach("map", Attachment::fake_image("map.png", 360, 540))
        .attach("picture", Attachment::fake_image("picture.png", 360, 540))
        .await
        .assert_redirect();
    landscape.refresh().await?;
    assert_ne!(landscape.picture, "cGljdHVyZQ==");

    Ok(())
}

#[laravel::test]
async fn a_landscape_gets_its_other_hour_and_loses_it(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let landscape = landscape_of(&pack, "harbour").await?;
    let url = format!("/packs/{}/landscapes/{}/other", pack.id, landscape.id);
    let air = [
        ("moon", ""),
        ("lamp", r#"{"x":214,"y":377}"#),
        ("mist_rgb", "#C4D8E4"),
        ("mist_percent", "70"),
        ("leaves", "3"),
    ];

    // There is nothing to see or to change before it is painted, and it is not painted without a picture.
    app.get(format!("{url}/picture"))
        .acting_as(&user)
        .await
        .assert_not_found();
    app.put(&url).acting_as(&user).form(air).await.assert_not_found();
    app.delete(&url).acting_as(&user).await.assert_not_found();
    app.post(&url)
        .acting_as(&user)
        .attach("map", Attachment::fake_image("map.png", 360, 540))
        .await
        .assert_invalid(&["picture"]);
    app.post(&url)
        .acting_as(&user)
        .attach("picture", Attachment::fake_image("noon.png", 320, 540))
        .attach("map", Attachment::fake_image("map.png", 360, 540))
        .await
        .assert_invalid(&["picture"]);

    app.post(&url)
        .acting_as(&user)
        .attach("picture", Attachment::fake_image("noon.png", 360, 540))
        .attach("map", Attachment::fake_image("map.png", 360, 540))
        .await
        .assert_redirect();
    for layer in ["picture", "map"] {
        app.get(format!("{url}/{layer}"))
            .acting_as(&user)
            .await
            .assert_ok()
            .assert_header("content-type", "image/png");
    }

    app.put(&url).acting_as(&user).form(air).await.assert_redirect();
    let mut hour = landscape.other().first().await?.expect("the other hour was made");
    assert_eq!(
        (hour.moon.clone(), hour.lamp.clone()),
        (None, Some(json!({ "x": 214, "y": 377 })))
    );
    assert_eq!(
        (hour.mist_rgb.as_str(), hour.mist_percent, hour.leaves),
        ("#c4d8e4", 70, 3)
    );
    app.put(&url)
        .acting_as(&user)
        .form([("mist_rgb", "blue"), ("mist_percent", "70"), ("leaves", "3")])
        .await
        .assert_invalid(&["mist_rgb"]);

    // Painted again it is the same one, with what hangs in it.
    let before = hour.picture.clone();
    app.post(&url)
        .acting_as(&user)
        .attach("map", Attachment::fake_image("map.png", 360, 540))
        .await
        .assert_redirect();
    hour.refresh().await?;
    assert_eq!((hour.picture, hour.leaves), (before, 3));

    app.delete(&url).acting_as(&user).await.assert_redirect();
    assert_eq!(landscape.other().count().await?, 0);
    assert_eq!(pack.landscapes().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn a_phrase_has_a_mood_fits_the_screen_and_may_belong_to_a_landscape(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let landscape = landscape_of(&pack, "harbour").await?;
    let url = format!("/packs/{}/thoughts", pack.id);
    let long = "a".repeat(81);
    let moons = "🌙".repeat(41);

    for (mood, text, place, field) in [
        ("sadness", "Who waits?", "", "mood"),
        ("time", "", "", "text"),
        ("time", long.as_str(), "", "text"),
        ("time", moons.as_str(), "", "text"),
        ("time", "Who waits?", "beach", "landscape"),
    ] {
        app.post(&url)
            .acting_as(&user)
            .form([("mood", mood), ("text", text), ("landscape", place)])
            .await
            .assert_invalid(&[field]);
    }

    app.post(&url)
        .acting_as(&user)
        .form([
            ("mood", "time"),
            ("text", "Who waits?"),
            ("text_es", "¿Quién espera?"),
            ("landscape", "harbour"),
        ])
        .await
        .assert_redirect();
    let mut thought = pack.thoughts().first().await?.expect("the phrase was kept");
    assert_eq!(thought.texts, json!({ "en": "Who waits?", "es": "¿Quién espera?" }));
    assert_eq!(thought.landscape.as_deref(), Some("harbour"));

    app.put(format!("{url}/{}", thought.id))
        .acting_as(&user)
        .form([("mood", "bonds"), ("text", "Who waits?"), ("landscape", "harbour")])
        .await
        .assert_redirect();
    thought.refresh().await?;
    assert_eq!(thought.mood, "bonds");

    // The landscape goes, the phrase stays.
    app.delete(format!("/packs/{}/landscapes/{}", pack.id, landscape.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    thought.refresh().await?;
    assert_eq!(thought.landscape, None);

    app.delete(format!("{url}/{}", thought.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    assert_eq!(pack.thoughts().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn an_export_carries_the_landscapes_with_their_files_and_the_phrases(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let mut landscape = landscape_of(&pack, "harbour").await?;
    create!(PackThought {
        pack: &pack,
        mood: "time",
        texts: json!({ "en": "Who waits?" }),
        landscape: "harbour",
    })
    .await?;

    assert_eq!(
        problems(&pack, &PackParts::of(&pack).await?),
        ["Landscape \"harbour\" suits no mood yet. Choose at least one."]
    );

    update!(landscape {
        moods: "longing,time",
        lamp: Some(json!({ "x": 214, "y": 377 })),
    })
    .await?;
    let parts = PackParts::of(&pack).await?;
    let file = export(&pack, &user, &parts);

    assert!(problems(&pack, &parts).is_empty());
    assert_eq!(
        file["pack"]["landscapes"],
        json!([{
            "id": "harbour",
            "names": { "en": "Harbour" },
            "picture": "landscapes/harbour.png",
            "map": "landscapes/harbour-map.png",
            "moods": ["longing", "time"],
            "byDay": false,
            "mist": { "rgb": "#8a94b8", "percent": 100 },
            "leaves": 2,
            "lamp": { "x": 214, "y": 377 },
        }])
    );
    assert_eq!(
        file["pack"]["thoughts"],
        json!([{ "mood": "time", "texts": { "en": "Who waits?" }, "landscape": "harbour" }])
    );
    assert_eq!(file["files"]["landscapes/harbour.png"], "cGljdHVyZQ==");
    assert_eq!(file["files"]["landscapes/harbour-map.png"], "bWFw");

    Ok(())
}

#[laravel::test]
async fn an_export_carries_both_hours_of_a_landscape(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let pack = pack_of(&user).await?;
    let landscape = landscape_of(&pack, "harbour").await?;
    create!(PackLandscapeHour {
        pack_landscape: &landscape,
        moon: Some(json!({ "style": "silver", "high": { "x": 1, "y": 2 }, "low": { "x": 3, "y": 4 } })),
        picture: "bm9vbg==",
        map: "bm9vbiBtYXA=",
    })
    .await?;

    let file = export(&pack, &user, &PackParts::of(&pack).await?);

    assert_eq!(
        file["pack"]["landscapes"][0]["otherHour"],
        json!({
            "picture": "landscapes/harbour/other.png",
            "map": "landscapes/harbour/other-map.png",
            "mist": { "rgb": "#8a94b8", "percent": 100 },
            "leaves": 2,
            "moon": { "style": "silver", "high": { "x": 1, "y": 2 }, "low": { "x": 3, "y": 4 } },
        })
    );
    assert_eq!(file["files"]["landscapes/harbour.png"], "cGljdHVyZQ==");
    assert_eq!(file["files"]["landscapes/harbour/other.png"], "bm9vbg==");
    assert_eq!(file["files"]["landscapes/harbour/other-map.png"], "bm9vbiBtYXA=");

    Ok(())
}

#[laravel::test]
async fn a_landscape_is_only_changed_by_its_creator_while_the_pack_is_open(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let mut pack = pack_of(&user).await?;
    let other = pack_of(&user).await?;
    let landscape = landscape_of(&pack, "harbour").await?;
    let thought = create!(PackThought {
        pack: &pack,
        mood: "time",
        texts: json!({ "en": "Who waits?" })
    })
    .await?;
    let page = format!("/packs/{}/landscapes/{}", pack.id, landscape.id);

    for address in [
        page.clone(),
        format!("{page}/picture"),
        format!("{page}/map"),
        format!("{page}/other/picture"),
        format!("{page}/other/map"),
    ] {
        app.get(address).acting_as(&stranger).await.assert_forbidden();
    }
    app.delete(format!("{page}/other"))
        .acting_as(&stranger)
        .await
        .assert_forbidden();
    app.delete(&page).acting_as(&stranger).await.assert_forbidden();
    app.delete(format!("/packs/{}/thoughts/{}", pack.id, thought.id))
        .acting_as(&stranger)
        .await
        .assert_forbidden();

    // One pack's address never reaches into another.
    app.get(format!("/packs/{}/landscapes/{}", other.id, landscape.id))
        .acting_as(&user)
        .await
        .assert_not_found();
    app.delete(format!("/packs/{}/thoughts/{}", other.id, thought.id))
        .acting_as(&user)
        .await
        .assert_not_found();

    update!(pack {
        status: PackStatus::Submitted
    })
    .await?;
    app.get(&page).acting_as(&user).await.assert_ok();
    app.delete(&page).acting_as(&user).await.assert_forbidden();

    Ok(())
}
