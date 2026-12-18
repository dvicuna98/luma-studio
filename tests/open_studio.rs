mod support;

use app::models::{Message, MessageKind, Pack, Role, User};
use app::testing::create_open;
use laravel::model::create;
use laravel::testing::prelude::*;

const JOINING: [(&str, &str); 5] = [
    ("kind", "artist"),
    ("name", "Ada"),
    ("email", "ada@example.com"),
    ("subject", "I draw small islands"),
    (
        "body",
        "I have drawn pixel art for years and would love to make packs for LUMA.",
    ),
];

/// The one visitor there is.
async fn visitor() -> laravel::Result<User> {
    Ok(User::first_where(User::role.eq(Role::Visitor))
        .await?
        .expect("a visitor exists"))
}

#[laravel::test(app = create_open)]
async fn an_open_studio_asks_nobody_to_sign_in(app: Application) {
    support::trust(&app, "good-token", "ada@example.com");

    app.get("/")
        .await
        .assert_inertia()
        .component("Landing")
        .equals("accounts", false);
    // The pages of the studio send whoever has not come in to the front page, where the way in is.
    app.get("/packs").await.assert_redirect_to("/login");
    app.get("/login").await.assert_redirect_to("/");

    app.post("/login")
        .form([("id_token", "good-token")])
        .await
        .assert_not_found();
    app.post("/dev-login")
        .form([("email", "ada@example.com")])
        .await
        .assert_not_found();
    app.assert_database_count("users", 0).await;
}

#[laravel::test(app = create_open)]
async fn opening_the_studio_gives_a_visitor_a_corner_of_their_own(app: Application) -> laravel::Result<()> {
    let door = app.post("/visit").await;
    door.assert_redirect_to("/").assert_authenticated();

    let visitor = visitor().await?;
    assert!(visitor.is_visitor());
    assert!(visitor.email.ends_with("@studio.invalid"));

    app.get("/")
        .with_cookies_from(&door)
        .await
        .assert_inertia()
        .component("Home")
        .equals("auth.user.role", "visitor")
        .equals("accounts", false);
    app.post("/packs")
        .with_cookies_from(&door)
        .form([("name", "Sea Places")])
        .await
        .assert_redirect();
    assert_eq!(visitor.packs().count().await?, 1);

    // Coming in again from the same browser opens the same corner.
    app.post("/visit")
        .with_cookies_from(&door)
        .await
        .assert_redirect_to("/");
    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test(app = create_open)]
async fn a_visitor_sees_only_their_own_packs(app: Application) -> laravel::Result<()> {
    let one = User::factory().visitor().create().await?;
    let other = User::factory().visitor().create().await?;
    let pack = create!(Pack::factory() { user: &one }).await?;

    app.get(format!("/packs/{}", pack.id)).acting_as(&one).await.assert_ok();
    app.get(format!("/packs/{}", pack.id))
        .acting_as(&other)
        .await
        .assert_forbidden();
    app.get(format!("/packs/{}/luma", pack.id))
        .acting_as(&other)
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test(app = create_open)]
async fn a_pack_leaves_an_open_studio_as_a_luma_file_and_no_other_way(app: Application) -> laravel::Result<()> {
    let visitor = User::factory().visitor().create().await?;
    let pack = create!(Pack::factory() { user: &visitor, name: "Sea Places" }).await?;
    support::redesign(&pack, "bench", 16, 11).await?;
    let url = format!("/packs/{}", pack.id);

    app.get(&url)
        .acting_as(&visitor)
        .await
        .assert_inertia()
        .component("Packs/Show")
        .equals("can.update", true)
        .equals("can.luma_file", true)
        .equals("can.export", false)
        .equals("can.submit", false)
        .equals("can.publish", false);
    app.get(format!("{url}/luma"))
        .acting_as(&visitor)
        .await
        .assert_download("sea-places.luma");

    app.get(format!("{url}/export"))
        .acting_as(&visitor)
        .await
        .assert_not_found();
    app.post(format!("{url}/submission"))
        .acting_as(&visitor)
        .await
        .assert_not_found();
    app.post(format!("{url}/publication"))
        .acting_as(&visitor)
        .await
        .assert_not_found();
    app.get("/terms").acting_as(&visitor).await.assert_not_found();
    app.post("/logout").acting_as(&visitor).await.assert_not_found();

    Ok(())
}

#[laravel::test(app = create_open)]
async fn nobody_reviews_or_publishes_in_an_open_studio(app: Application) -> laravel::Result<()> {
    let owner = User::factory().admin().create().await?;
    let creator = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &creator }).await?;
    support::redesign(&pack, "bench", 16, 11).await?;
    let url = format!("/packs/{}", pack.id);

    for path in ["/admin", "/admin/reviews", "/admin/messages", "/admin/invites"] {
        app.get(path).acting_as(&owner).await.assert_not_found();
    }
    app.get("/")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Home")
        .equals("review_queue", serde_json::Value::Null);

    app.get(&url)
        .acting_as(&creator)
        .await
        .assert_inertia()
        .equals("can.export", false)
        .equals("can.submit", false)
        .equals("can.luma_file", true);
    app.post(format!("{url}/submission"))
        .acting_as(&creator)
        .await
        .assert_not_found();
    app.get(format!("{url}/export"))
        .acting_as(&owner)
        .await
        .assert_not_found();

    Ok(())
}

#[laravel::test(app = create_open)]
async fn asking_to_join_luma_still_reaches_us_from_an_open_studio(app: Application) -> laravel::Result<()> {
    let visitor = User::factory().visitor().create().await?;

    app.post("/messages").form(JOINING).await.assert_redirect();
    app.post("/messages")
        .acting_as(&visitor)
        .form(JOINING)
        .await
        .assert_redirect();

    app.assert_database_count("messages", 2).await;
    app.assert_database_has(
        "messages",
        json!({ "kind": "artist", "email": "ada@example.com", "user_id": null }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn a_studio_with_accounts_has_no_door_for_visitors(app: Application) {
    app.get("/").await.assert_inertia().equals("accounts", true);
    app.post("/visit").await.assert_not_found();
    app.assert_database_count("users", 0).await;
}

#[laravel::test]
async fn once_the_studio_has_accounts_a_visitor_is_asked_to_sign_in(app: Application) -> laravel::Result<()> {
    let visitor = User::factory().visitor().create().await?;
    create!(Pack::factory() { user: &visitor }).await?;

    app.get("/packs")
        .acting_as(&visitor)
        .await
        .assert_redirect_to("/login")
        .assert_guest()
        .assert_session_has("visitor", visitor.id);
    // The pages open to everyone end the visit as well, so nobody stays half signed in.
    app.get("/about")
        .acting_as(&visitor)
        .await
        .assert_redirect_to("/login")
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn what_a_visitor_made_goes_to_the_account_they_sign_in_with(app: Application) -> laravel::Result<()> {
    let visitor = User::factory().visitor().create().await?;
    let pack = create!(Pack::factory() { user: &visitor, name: "Sea Places" }).await?;
    let message = create!(Message {
        kind: MessageKind::Suggestion,
        user_id: Some(visitor.id),
        subject: "A pond for the island",
        body: "It would be lovely to have a pond with a few ducks in it.",
    })
    .await?;
    support::trust(&app, "good-token", "ada@example.com");

    app.post("/login")
        .with_session(json!({ "visitor": visitor.id }))
        .form([("id_token", "good-token")])
        .await
        .assert_redirect_to("/")
        .assert_session_missing("visitor");

    let ada = User::first_where(User::email.eq("ada@example.com"))
        .await?
        .expect("the account exists");
    assert_eq!(ada.role, Role::Guest);
    assert_eq!(Pack::find_or_fail(pack.id).await?.user_id, ada.id);
    assert_eq!(Message::find_or_fail(message.id).await?.user_id, Some(ada.id));
    assert!(User::find(visitor.id).await?.is_none());

    Ok(())
}

#[laravel::test]
async fn signing_in_takes_nothing_from_an_account_of_someone_elses(app: Application) -> laravel::Result<()> {
    let creator = User::factory().create().await?;
    let pack = create!(Pack::factory() { user: &creator }).await?;
    support::trust(&app, "good-token", "ada@example.com");

    // A session that names an account which is no visitor: nothing a browser can do, but nothing to trust either.
    app.post("/login")
        .with_session(json!({ "visitor": creator.id }))
        .form([("id_token", "good-token")])
        .await
        .assert_redirect_to("/");

    assert_eq!(Pack::find_or_fail(pack.id).await?.user_id, creator.id);
    assert!(User::find(creator.id).await?.is_some());

    Ok(())
}

#[laravel::test(app = create_open)]
async fn the_owner_of_an_open_studio_reads_its_messages_from_the_console(app: Application) -> laravel::Result<()> {
    app.command("messages")
        .await
        .assert_successful()
        .assert_output_contains("No open messages.");

    app.post("/messages").form(JOINING).await.assert_redirect();

    app.command("messages")
        .await
        .assert_successful()
        .assert_output_contains("artist")
        .assert_output_contains("Ada <ada@example.com>")
        .assert_output_contains("I draw small islands")
        .assert_output_contains("would love to make packs for LUMA");

    Ok(())
}
