use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Message, MessageStatus, Pack, PackStatus, User};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user = request.user::<User>().await?;
        let waiting = match &user {
            Some(user) if user.is_admin() => Some(
                Pack::query()
                    .filter(Pack::status.eq(PackStatus::Submitted))
                    .count()
                    .await?,
            ),
            _ => None,
        };
        let unread = match &user {
            Some(user) if user.is_admin() => Some(
                Message::query()
                    .filter(Message::status.eq(MessageStatus::Open))
                    .count()
                    .await?,
            ),
            _ => None,
        };
        let user = user.map(|user| json!({ "id": user.id, "name": user.name, "email": user.email, "role": user.role }));

        Ok(props! {
            name => laravel::config().app.name.clone(),
            auth => json!({ "user": user }),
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
