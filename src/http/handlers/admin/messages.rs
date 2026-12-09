use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;

use crate::models::{Invite, Message, MessageStatus};

/// The most messages the inbox shows at once, newest first.
const SHOWN: u64 = 300;

#[laravel::input]
#[validate(authenticated)]
pub struct Triage {
    pub status: MessageStatus,
}

pub async fn index() -> laravel::Result<Page> {
    let messages = Message::query()
        .order_by(Message::created_at.desc())
        .order_by(Message::id.desc())
        .limit(SHOWN)
        .get()
        .await?;

    // The addresses already invited, so an artist is not offered an invitation twice.
    let invited: Vec<String> = Invite::query()
        .get()
        .await?
        .into_iter()
        .map(|invite| invite.email)
        .collect();

    Ok(inertia::render("Admin/Messages", props! { messages, invited }))
}

pub async fn update(mut message: Message, Valid(triage): Valid<Triage>) -> laravel::Result<Redirect> {
    update!(message { status: triage.status }).await?;

    Ok(redirect!(index))
}

pub async fn destroy(message: Message) -> laravel::Result<Redirect> {
    message.delete().await?;
    inertia::flash("toast", "Message deleted.")?;

    Ok(redirect!(index))
}
