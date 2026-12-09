mod support;

use app::models::{Invite, Role, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_are_sent_to_the_login_page(app: Application) {
    app.get("/packs").await.assert_redirect_to("/login");
    app.get("/login")
        .await
        .assert_inertia()
        .component("Login")
        .equals("devLogin", false);
}

#[laravel::test]
async fn a_verified_sign_in_creates_a_guest_account(app: Application) -> laravel::Result<()> {
    support::trust(&app, "good-token", "Ada@Example.com");

    app.post("/login")
        .form([("id_token", "good-token")])
        .await
        .assert_redirect_to("/");

    let user = User::first_where(User::email.eq("ada@example.com"))
        .await?
        .expect("the account exists");
    assert_eq!(user.role, Role::Guest);
    assert_eq!(user.firebase_uid.as_deref(), Some("uid-Ada@Example.com"));

    Ok(())
}

#[laravel::test]
async fn an_untrusted_token_signs_nobody_in(app: Application) {
    support::trust(&app, "good-token", "ada@example.com");

    app.post("/login")
        .form([("id_token", "forged")])
        .await
        .assert_invalid(&["id_token"]);

    app.assert_database_count("users", 0).await;
}

#[laravel::test]
async fn invited_people_sign_in_as_creators(app: Application) -> laravel::Result<()> {
    let owner = User::factory().admin().create().await?;
    create!(Invite {
        email: "ada@example.com",
        invited_by: owner.id
    })
    .await?;
    support::trust(&app, "good-token", "ada@example.com");

    app.post("/login")
        .form([("id_token", "good-token")])
        .await
        .assert_redirect();

    let user = User::first_where(User::email.eq("ada@example.com"))
        .await?
        .expect("the account exists");
    assert_eq!(user.role, Role::Creator);

    Ok(())
}

#[laravel::test]
async fn the_owner_signs_in_as_admin(app: Application) -> laravel::Result<()> {
    support::trust(&app, "good-token", "owner@example.com");

    app.post("/login")
        .form([("id_token", "good-token")])
        .await
        .assert_redirect();

    let user = User::first_where(User::email.eq("owner@example.com"))
        .await?
        .expect("the account exists");
    assert_eq!(user.role, Role::Admin);

    Ok(())
}

#[laravel::test]
async fn signing_in_again_reuses_the_account(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() { email: "ada@example.com" }).await?;
    support::trust(&app, "good-token", "ada@example.com");

    app.post("/login")
        .form([("id_token", "good-token")])
        .await
        .assert_redirect();

    app.assert_database_count("users", 1).await;
    assert_eq!(User::find_or_fail(user.id).await?.role, Role::Guest);

    Ok(())
}

#[laravel::test]
async fn the_developer_login_is_off_unless_enabled(app: Application) {
    app.post("/dev-login")
        .form([("email", "ada@example.com")])
        .await
        .assert_not_found();

    app.assert_database_count("users", 0).await;
}

#[laravel::test]
async fn users_can_sign_out(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/logout").acting_as(&user).await.assert_redirect_to("/login");

    Ok(())
}
