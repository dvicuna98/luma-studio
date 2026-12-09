use laravel::auth::Auth;
use laravel::inertia;
use laravel::model::create;
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::{ValidRequest, invalid};

use crate::models::{Message, MessageKind, User};

/// How many messages one address may leave. The route is throttled as well, whatever the request holds.
const HOURLY: u32 = 5;
const DAILY: u32 = 15;

/// What a visitor writes from the landing page. Everything is kept as plain text and shown as plain text;
/// control characters are refused, and the one-line fields refuse markup too.
#[laravel::input]
#[validate(anyone)]
pub struct NewMessage {
    pub kind: MessageKind,
    #[validate(max_length(60), not_regex(r"[<>\x00-\x1F\x7F]"))]
    pub name: Option<String>,
    #[transform(lowercase)]
    #[validate(required_if(kind, "artist"), email, max_length(255))]
    pub email: Option<String>,
    #[validate(required, min_length(4), max_length(120), not_regex(r"[<>\x00-\x1F\x7F]"))]
    pub subject: String,
    #[validate(
        required,
        min_length(10),
        max_length(2000),
        not_regex(r"[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]")
    )]
    pub body: String,
    #[validate(
        prohibited_unless(kind, "bug"),
        max_length(2000),
        not_regex(r"[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]")
    )]
    pub steps: Option<String>,
    #[validate(prohibited_unless(kind, "artist"), url, max_length(300), not_regex(r#"[<>"'\s]"#))]
    pub link: Option<String>,
    /// A field people never see. Only a script fills it in.
    #[validate(max_length(300))]
    pub website: Option<String>,
}

pub async fn store(auth: Auth<User>, new: ValidRequest<NewMessage>) -> laravel::Result<Redirect> {
    // A script is thanked like anyone else, so it learns nothing, and nothing is kept.
    if new.website.is_some() {
        return thanks();
    }

    let ip = new.request().ip();
    let allowed = rate_limit::attempt(&format!("messages:hour:{ip}"), Limit::per_hour(HOURLY))
        .await?
        .is_ok()
        && rate_limit::attempt(&format!("messages:day:{ip}"), Limit::per_day(DAILY))
            .await?
            .is_ok();
    if !allowed {
        invalid!(body => "You have sent several messages already. Please try again later.");
    }

    let user_id = auth.user().await?.map(|user| user.id);
    create!(Message {
        kind: new.kind,
        user_id,
        name: new.name.clone(),
        email: new.email.clone(),
        subject: new.subject.clone(),
        body: new.body.clone(),
        steps: new.steps.clone(),
        link: new.link.clone(),
    })
    .await?;

    thanks()
}

fn thanks() -> laravel::Result<Redirect> {
    inertia::flash("toast", "Thank you. Your message reached us.")?;

    Ok(Redirect::back())
}
