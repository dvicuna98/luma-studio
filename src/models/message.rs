use laravel::model::model;
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

/// Something a visitor wrote to the owner from the landing page.
#[model]
pub struct Message {
    pub id: u64,
    pub kind: MessageKind,
    #[default]
    pub status: MessageStatus,
    /// The account that wrote it, when the visitor was signed in.
    pub user_id: Option<u64>,
    pub name: Option<String>,
    pub email: Option<String>,
    pub subject: String,
    pub body: String,
    /// How to make a bug happen again.
    pub steps: Option<String>,
    /// Where an artist's work can be seen.
    pub link: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum MessageKind {
    /// An idea for the launcher or the studio.
    Suggestion,
    /// Something that does not work.
    Bug,
    /// An artist asking to publish from the studio.
    Artist,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum MessageStatus {
    #[default]
    Open,
    Done,
}
