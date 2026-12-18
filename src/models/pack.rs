use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::config::services;
use crate::models::{PackItem, PackLandscape, PackLook, PackPicture, PackScene, PackThought, Sprite, User};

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
    /// The launcher's sprite catalog version the pack is drawn for.
    #[default]
    pub catalog_version: u32,
    /// The pack's colours that stay bright at night, as `#rrggbb` separated by commas.
    #[default]
    pub glow_colours: String,
    /// The pack's theme file, when it brings one.
    pub theme: Option<String>,
    /// Who made what, one line each.
    pub credits: Option<String>,
    pub release_notes: Option<String>,
    pub published_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
    #[has_many]
    pub sprites: HasMany<Sprite>,
    #[has_many]
    pub looks: HasMany<PackLook>,
    #[has_many]
    pub items: HasMany<PackItem>,
    #[has_many]
    pub scenes: HasMany<PackScene>,
    #[has_many]
    pub landscapes: HasMany<PackLandscape>,
    #[has_many]
    pub thoughts: HasMany<PackThought>,
    #[has_many]
    pub pictures: HasMany<PackPicture>,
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
    /// Approved and handed to players as a content pack app.
    Published,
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
        services::accounts() && (user.is_admin() || (user.id == pack.user_id && user.can_publish()))
    }

    /// Whoever made a pack takes it as a `.luma` file, to pass along themselves: no invitation is
    /// needed, since nothing is published and LUMA checks the file whoever it comes from.
    pub fn luma_file(user: &User, pack: &Pack) -> bool {
        user.id == pack.user_id || user.is_admin()
    }

    pub fn submit(user: &User, pack: &Pack) -> bool {
        services::accounts() && user.id == pack.user_id && user.can_publish() && pack.is_open()
    }

    pub fn withdraw(user: &User, pack: &Pack) -> bool {
        services::accounts() && user.id == pack.user_id && pack.status == PackStatus::Submitted
    }

    /// Only the owner publishes, and only what was approved.
    pub fn publish(user: &User, pack: &Pack) -> bool {
        services::accounts() && user.is_admin() && matches!(pack.status, PackStatus::Approved | PackStatus::Published)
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
