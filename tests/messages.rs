mod support;

use app::models::{Message, MessageKind, MessageStatus, User};
use laravel::model::create;
use laravel::testing::prelude::*;

const SUGGESTION: [(&str, &str); 3] = [
    ("kind", "suggestion"),
    ("subject", "A pond for the island"),
    ("body", "It would be lovely to have a pond with a few ducks in it."),
];

#[laravel::test]
async fn visitors_see_the_landing_page(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/").await.assert_inertia().component("Landing");
    app.get("/about").await.assert_inertia().component("Landing");
    app.get("/about")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Landing");
    app.get("/").acting_as(&user).await.assert_inertia().component("Home");
    app.get("/privacy").await.assert_inertia().component("Privacy");

    Ok(())
}

#[laravel::test]
async fn anyone_can_leave_a_suggestion(app: Application) -> laravel::Result<()> {
    app.post("/messages").form(SUGGESTION).await.assert_redirect();

    app.assert_database_has(
        "messages",
        json!({ "kind": "suggestion", "status": "open", "subject": "A pond for the island", "user_id": null }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn a_signed_in_visitors_message_is_tied_to_their_account(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/messages")
        .acting_as(&user)
        .form(SUGGESTION)
        .await
        .assert_redirect();

    app.assert_database_has("messages", json!({ "user_id": user.id })).await;

    Ok(())
}

#[laravel::test]
async fn a_bug_report_keeps_its_steps(app: Application) -> laravel::Result<()> {
    app.post("/messages")
        .form([
            ("kind", "bug"),
            ("subject", "The cat walks on water"),
            ("body", "After resizing the island the cat leaves the grass."),
            (
                "steps",
                "1. Resize the island\n2. Wait for the cat <script>alert(1)</script>",
            ),
            ("email", "Ada@Example.com"),
        ])
        .await
        .assert_redirect();

    let message = Message::query().first_or_fail().await?;
    assert_eq!(message.kind, MessageKind::Bug);
    assert_eq!(message.email.as_deref(), Some("ada@example.com"));
    // Text is kept as it was written; it is only ever shown as text.
    assert!(message.steps.unwrap().contains("<script>"));

    Ok(())
}

#[laravel::test]
async fn an_artist_must_say_how_to_reach_them(app: Application) -> laravel::Result<()> {
    let artist = [
        ("kind", "artist"),
        ("subject", "I would love to draw for LUMA"),
        ("body", "I have been drawing pixel art for five years."),
        ("link", "https://example.com/portfolio"),
    ];

    app.post("/messages").form(artist).await.assert_invalid(&["email"]);
    app.post("/messages")
        .form(
            artist
                .into_iter()
                .chain([("email", "pix@example.com")])
                .collect::<Vec<_>>(),
        )
        .await
        .assert_redirect();

    app.assert_database_has(
        "messages",
        json!({ "kind": "artist", "link": "https://example.com/portfolio" }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn messages_are_validated(app: Application) -> laravel::Result<()> {
    let with = |field: &'static str, value: &'static str| {
        SUGGESTION
            .into_iter()
            .filter(move |(name, _)| *name != field)
            .chain([(field, value)])
            .collect::<Vec<_>>()
    };
    let long = "x".repeat(2001);

    app.post("/messages")
        .form(with("kind", "spam"))
        .await
        .assert_invalid(&["kind"]);
    app.post("/messages")
        .form(with("subject", "Hi"))
        .await
        .assert_invalid(&["subject"]);
    app.post("/messages")
        .form(with("subject", "<img src=x onerror=alert(1)>"))
        .await
        .assert_invalid(&["subject"]);
    app.post("/messages")
        .form(with("body", "Short"))
        .await
        .assert_invalid(&["body"]);
    app.post("/messages")
        .form([
            ("kind", "suggestion"),
            ("subject", "A long one"),
            ("body", long.as_str()),
        ])
        .await
        .assert_invalid(&["body"]);
    app.post("/messages")
        .form(with("body", "A bell \u{7} hides in this text."))
        .await
        .assert_invalid(&["body"]);
    app.post("/messages")
        .form(with("email", "nobody"))
        .await
        .assert_invalid(&["email"]);
    app.post("/messages")
        .form(with("name", "<b>Ada</b>"))
        .await
        .assert_invalid(&["name"]);
    app.travel(5.minutes());

    // Steps belong to bugs and links to artists.
    app.post("/messages")
        .form(with("steps", "Do this"))
        .await
        .assert_invalid(&["steps"]);
    app.post("/messages")
        .form(with("link", "https://example.com"))
        .await
        .assert_invalid(&["link"]);
    app.post("/messages")
        .form([
            ("kind", "artist"),
            ("email", "pix@example.com"),
            ("subject", "My work"),
            ("body", "Here is where you can see it."),
            ("link", "javascript:alert(1)"),
        ])
        .await
        .assert_invalid(&["link"]);

    app.assert_database_count("messages", 0).await;

    Ok(())
}

#[laravel::test]
async fn a_script_that_fills_the_hidden_field_is_thanked_and_ignored(app: Application) -> laravel::Result<()> {
    app.post("/messages")
        .form(
            SUGGESTION
                .into_iter()
                .chain([("website", "https://spam.example")])
                .collect::<Vec<_>>(),
        )
        .await
        .assert_redirect();

    app.assert_database_count("messages", 0).await;

    Ok(())
}

#[laravel::test]
async fn one_address_can_only_leave_a_few_messages(app: Application) -> laravel::Result<()> {
    for _ in 0..5 {
        app.post("/messages").form(SUGGESTION).await.assert_redirect();
        app.travel(1.minutes());
    }

    app.post("/messages").form(SUGGESTION).await.assert_invalid(&["body"]);
    app.assert_database_count("messages", 5).await;

    // Someone else is not held back by it.
    app.post("/messages")
        .with_ip([203, 0, 113, 7])
        .form(SUGGESTION)
        .await
        .assert_redirect();
    app.assert_database_count("messages", 6).await;

    Ok(())
}

#[laravel::test]
async fn a_flood_is_turned_away_before_it_is_read(app: Application) -> laravel::Result<()> {
    for _ in 0..8 {
        app.post("/messages")
            .form([("kind", "spam")])
            .await
            .assert_invalid(&["kind"]);
    }

    app.post("/messages").form(SUGGESTION).await.assert_status(429);
    app.assert_database_count("messages", 0).await;

    Ok(())
}

#[laravel::test]
async fn only_the_owner_reads_and_triages_messages(app: Application) -> laravel::Result<()> {
    let creator = User::factory().create().await?;
    let admin = User::factory().admin().create().await?;
    let message = create!(Message {
        kind: MessageKind::Bug,
        subject: "The cat walks on water",
        body: "After resizing the island the cat leaves the grass.",
    })
    .await?;
    let path = format!("/admin/messages/{}", message.id);

    app.get("/admin/messages").await.assert_redirect_to("/login");
    app.get("/admin/messages").acting_as(&creator).await.assert_forbidden();
    app.put(&path)
        .acting_as(&creator)
        .form([("status", "done")])
        .await
        .assert_forbidden();
    app.delete(&path).acting_as(&creator).await.assert_forbidden();

    app.get("/admin/messages")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Admin/Messages")
        .has_count("messages", 1)
        .equals("message_queue", 1);

    app.put(&path)
        .acting_as(&admin)
        .form([("status", "done")])
        .await
        .assert_redirect_to("/admin/messages");
    assert_eq!(Message::find_or_fail(message.id).await?.status, MessageStatus::Done);
    app.put(&path)
        .acting_as(&admin)
        .form([("status", "archived")])
        .await
        .assert_invalid(&["status"]);

    app.delete(&path)
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/messages");
    app.assert_database_count("messages", 0).await;

    Ok(())
}
