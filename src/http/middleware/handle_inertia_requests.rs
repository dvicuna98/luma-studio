use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::config::services;
use crate::models::{Message, MessageStatus, Pack, PackStatus, User};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user = request.user::<User>().await?;
        let accounts = services::accounts();
        // An open studio has nothing waiting for an owner: nothing is sent, and its inbox is closed.
        let owner = accounts && user.as_ref().is_some_and(User::is_admin);
        let waiting = match owner {
            true => Some(
                Pack::query()
                    .filter(Pack::status.eq(PackStatus::Submitted))
                    .count()
                    .await?,
            ),
            false => None,
        };
        let unread = match owner {
            true => Some(
                Message::query()
                    .filter(Message::status.eq(MessageStatus::Open))
                    .count()
                    .await?,
            ),
            false => None,
        };
        let user = user.map(|user| json!({ "id": user.id, "name": user.name, "email": user.email, "role": user.role }));

        Ok(props! {
            name => laravel::config().app.name.clone(),
            auth => json!({ "user": user }),
            // Whether the studio has accounts; without them it is open, and nothing is sent or reviewed.
            accounts,
            // How many packs wait for the owner, shown next to the reviews link.
            review_queue => waiting,
            // How many messages from the landing page are still open.
            message_queue => unread,
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
