mod support;

use app::models::{Invite, Pack, PackStatus, Role, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn only_admins_reach_the_admin_pages(app: Application) -> laravel::Result<()> {
    let creator = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;

    app.get("/admin/invites").await.assert_redirect_to("/login");
    app.get("/admin/invites").acting_as(&creator).await.assert_forbidden();
    app.get("/admin/reviews").acting_as(&creator).await.assert_forbidden();
    app.post("/admin/invites")
        .acting_as(&creator)
        .form([("email", "x@example.com")])
        .await
        .assert_forbidden();

    app.get("/admin/invites")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Admin/Invites");
    app.get("/admin/reviews")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Admin/Reviews/Index");

    Ok(())
}

#[laravel::test]
async fn inviting_someone_who_already_signed_in_makes_them_a_creator(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let guest = create!(User::factory().guest() { email: "ada@example.com" }).await?;

    app.post("/admin/invites")
        .acting_as(&admin)
        .form([("email", "Ada@Example.com")])
        .await
        .assert_redirect();

    app.assert_database_has("invites", json!({ "email": "ada@example.com", "invited_by": admin.id }))
        .await;
    assert_eq!(User::find_or_fail(guest.id).await?.role, Role::Creator);

    Ok(())
}

#[laravel::test]
async fn invitations_are_validated(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    create!(Invite {
        email: "ada@example.com",
        invited_by: admin.id
    })
    .await?;

    app.post("/admin/invites")
        .acting_as(&admin)
        .form([("email", "not an email")])
        .await
        .assert_invalid(&["email"]);
    app.post("/admin/invites")
        .acting_as(&admin)
        .form([("email", "ada@example.com")])
        .await
        .assert_invalid(&["email"]);
    app.post("/admin/invites")
        .acting_as(&admin)
        .form([("email", "bob@example.com"), ("note", "<script>")])
        .await
        .assert_invalid(&["note"]);

    Ok(())
}

#[laravel::test]
async fn removing_an_invitation_takes_publishing_away(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let creator = create!(User::factory() { email: "ada@example.com" }).await?;
    let invite = create!(Invite {
        email: "ada@example.com",
        invited_by: admin.id
    })
    .await?;

    app.delete(format!("/admin/invites/{}", invite.id))
        .acting_as(&admin)
        .await
        .assert_redirect();

    app.assert_model_missing(&invite).await;
    assert_eq!(User::find_or_fail(creator.id).await?.role, Role::Guest);

    Ok(())
}

#[laravel::test]
async fn admins_see_the_packs_waiting_for_review(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let pack = Pack::factory().submitted().create().await?;
    Pack::factory().create().await?;

    app.get("/admin/reviews")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .has_count("waiting", 1);
    app.get(format!("/admin/reviews/{}", pack.id))
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Admin/Reviews/Show")
        .equals("pack.name", "Autumn");

    Ok(())
}

#[laravel::test]
async fn admins_approve_a_pack(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let pack = Pack::factory().submitted().create().await?;

    app.put(format!("/admin/reviews/{}", pack.id))
        .acting_as(&admin)
        .form([("decision", "approve")])
        .await
        .assert_redirect_to("/admin/reviews");

    assert_eq!(Pack::find_or_fail(pack.id).await?.status, PackStatus::Approved);

    Ok(())
}

#[laravel::test]
async fn sending_a_pack_back_needs_a_reason(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let pack = Pack::factory().submitted().create().await?;
    let url = format!("/admin/reviews/{}", pack.id);

    app.put(&url)
        .acting_as(&admin)
        .form([("decision", "reject")])
        .await
        .assert_invalid(&["note"]);
    app.put(&url)
        .acting_as(&admin)
        .form([("decision", "burn")])
        .await
        .assert_invalid(&["decision"]);

    app.put(&url)
        .acting_as(&admin)
        .form([("decision", "reject"), ("note", "The roof is the wrong size.")])
        .await
        .assert_redirect();

    let pack = Pack::find_or_fail(pack.id).await?;
    assert_eq!(pack.status, PackStatus::Rejected);
    assert_eq!(pack.review_note.as_deref(), Some("The roof is the wrong size."));

    Ok(())
}

#[laravel::test]
async fn only_submitted_packs_are_reviewed(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let draft = Pack::factory().create().await?;

    app.put(format!("/admin/reviews/{}", draft.id))
        .acting_as(&admin)
        .form([("decision", "approve")])
        .await
        .assert_status(409);

    Ok(())
}
