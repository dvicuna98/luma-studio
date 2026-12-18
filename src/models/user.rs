use laravel::auth::{Authenticatable, RememberToken};
use laravel::hash::PasswordHash;
use laravel::model::{Faker, HasMany, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::Pack;

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: u64,
    pub name: String,
    pub email: String,
    #[serde(skip)]
    pub firebase_uid: Option<String>,
    #[default]
    pub role: Role,
    pub email_verified_at: Option<Timestamp>,
    /// The version of the contributor terms the user accepted, and when.
    pub terms_version: Option<u32>,
    pub terms_accepted_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub packs: HasMany<Pack>,
}

impl User {
    pub fn is_admin(&self) -> bool {
        self.role == Role::Admin
    }

    /// Whether this is someone working in an open studio, with no account of their own.
    pub fn is_visitor(&self) -> bool {
        self.role == Role::Visitor
    }

    /// Whether the user may take their work out of the studio: export it or send it for review.
    pub fn can_publish(&self) -> bool {
        matches!(self.role, Role::Creator | Role::Admin)
    }

    pub fn pack_limit(&self) -> u64 {
        match self.role {
            Role::Guest => 1,
            Role::Visitor => 10,
            Role::Creator | Role::Admin => 30,
        }
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Role {
    /// Signed in without an invitation: may draw, but not export or submit.
    #[default]
    Guest,
    /// Works in an open studio without an account: draws, and takes packs out as `.luma` files.
    Visitor,
    Creator,
    Admin,
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        create!(User {
            name: fake.name(),
            email: fake.unique().email(),
            role: Role::Creator,
            email_verified_at: laravel::now(),
            password: "password",
            terms_version: 1u32,
            terms_accepted_at: laravel::now(),
        })
    }

    /// Someone who has not accepted the contributor terms yet.
    pub fn without_terms(self) -> Self {
        self.state(|user, _| {
            user.terms_version(None::<u32>)
                .terms_accepted_at(None::<laravel::time::Timestamp>)
        })
    }

    pub fn guest(self) -> Self {
        self.state(|user, _| user.role(Role::Guest))
    }

    pub fn visitor(self) -> Self {
        self.state(|user, _| user.role(Role::Visitor))
    }

    pub fn admin(self) -> Self {
        self.state(|user, _| user.role(Role::Admin))
    }
}
