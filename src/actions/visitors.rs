//! Working in an open studio: a corner of one's own without an account.
//!
//! Where the studio has no accounts, whoever opens it gets a visitor: an account nobody signs in to,
//! kept for their browser. It owns what they draw, so everything else works as it does for anyone.

use laravel::model::{create, update};
use laravel::str;

use crate::models::{Message, Role, User};

/// Where a session keeps the visitor it was, between the studio asking for sign-in and the person signing in.
pub const SESSION_KEY: &str = "visitor";

/// The name a visitor goes by. Nobody typed it: pages greet a visitor without it.
const NAME: &str = "Visitor";

/// A new visitor, with an address no mail can reach and a password nobody knows.
pub async fn arrive() -> laravel::Result<User> {
    create!(User {
        name: NAME,
        email: format!("visitor-{}@studio.invalid", str::random(24).to_lowercase()),
        role: Role::Visitor,
        password: str::random(40),
    })
    .await
}

/// Hands what the visitor `visitor_id` made to the account they signed in with, and lets the visitor go.
/// Only a visitor is ever taken from: an account of someone's own keeps what is its.
pub async fn adopt(visitor_id: u64, user: &User) -> laravel::Result<()> {
    let Some(visitor) = User::find(visitor_id).await? else {
        return Ok(());
    };
    if !visitor.is_visitor() || visitor.id == user.id {
        return Ok(());
    }

    for mut pack in visitor.packs().get().await? {
        update!(pack { user_id: user.id }).await?;
    }
    for mut message in Message::query().filter(Message::user_id.eq(visitor.id)).get().await? {
        update!(message { user_id: Some(user.id) }).await?;
    }
    visitor.delete().await?;

    Ok(())
}
