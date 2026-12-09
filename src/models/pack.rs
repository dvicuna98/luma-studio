use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Sprite, User};

/// A set of sprites one creator draws to be shipped together.
#[model]
pub struct Pack {
    pub id: u64,
    pub user_id: u64,
    pub name: String,
    pub description: Option<String>,
    #[default]
    pub status: PackStatus,
    pub review_note: Option<String>,
    pub submitted_at: Option<Timestamp>,
    pub reviewed_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
    #[has_many]
    pub sprites: HasMany<Sprite>,
}

impl Pack {
    pub const SPRITE_LIMIT: u64 = 300;

    /// Whether the pack's sprites may still change.
    pub fn is_open(&self) -> bool {
        matches!(self.status, PackStatus::Draft | PackStatus::Rejected)
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum PackStatus {
    #[default]
    Draft,
    Submitted,
    Approved,
    Rejected,
}

pub struct PackPolicy;

#[policy]
impl PackPolicy {
    pub fn view(user: &User, pack: &Pack) -> bool {
        user.id == pack.user_id || user.is_admin()
    }

    pub fn update(user: &User, pack: &Pack) -> bool {
        user.id == pack.user_id && pack.is_open()
    }

    pub fn delete(user: &User, pack: &Pack) -> bool {
        user.id == pack.user_id && pack.status != PackStatus::Submitted
    }

    pub fn export(user: &User, pack: &Pack) -> bool {
        user.is_admin() || (user.id == pack.user_id && user.can_publish())
    }

    pub fn submit(user: &User, pack: &Pack) -> bool {
        user.id == pack.user_id && user.can_publish() && pack.is_open()
    }

    pub fn withdraw(user: &User, pack: &Pack) -> bool {
        user.id == pack.user_id && pack.status == PackStatus::Submitted
    }
}

#[factory(Pack)]
pub struct PackFactory;

impl PackFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Pack> {
        create!(Pack {
            user: User::factory(),
            name: "Autumn",
        })
    }

    pub fn submitted(self) -> Self {
        self.state(|pack, _| pack.status(PackStatus::Submitted).submitted_at(laravel::now()))
    }
}
