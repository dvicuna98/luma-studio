#![allow(dead_code)]

use std::sync::Arc;

use app::models::{Pack, Sprite};
use app::services::identity::{Identity, IdentityProvider};
use async_trait::async_trait;
use laravel::model::create;
use laravel::testing::prelude::*;

/// An identity provider that trusts exactly one token.
pub struct FakeIdentities {
    pub token: &'static str,
    pub identity: Identity,
}

#[async_trait]
impl IdentityProvider for FakeIdentities {
    async fn verify(&self, id_token: &str) -> laravel::Result<Option<Identity>> {
        Ok((id_token == self.token).then(|| self.identity.clone()))
    }
}

pub fn trust(app: &Application, token: &'static str, email: &str) {
    let identity = Identity {
        uid: Some(format!("uid-{email}")),
        email: email.to_string(),
        name: Some("Ada".into()),
    };

    app.swap_as(Arc::new(FakeIdentities { token, identity }) as Arc<dyn IdentityProvider>);
}

/// Adds a drawn redesign of a launcher sprite that stands still to a pack.
pub async fn redesign(pack: &Pack, slot: &str, width: u32, height: u32) -> laravel::Result<Sprite> {
    animation(pack, slot, width, height, 1).await
}

/// Adds a drawn redesign of a launcher sprite to a pack, in as many frames as given.
pub async fn animation(pack: &Pack, slot: &str, width: u32, height: u32, frames: u32) -> laravel::Result<Sprite> {
    create!(Sprite {
        pack,
        name: slot,
        slot: slot,
        category: "decor",
        width,
        height,
        palette: "#ffcc00",
        pixels: "01".repeat((width * height * frames) as usize),
        frames,
        holds: vec!["300"; frames as usize].join(","),
    })
    .await
}
