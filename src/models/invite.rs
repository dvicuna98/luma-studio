use laravel::model::model;
use laravel::time::Timestamp;

/// An email address the owner allowed to publish from the studio.
#[model]
pub struct Invite {
    pub id: u64,
    pub email: String,
    pub note: Option<String>,
    pub invited_by: u64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
