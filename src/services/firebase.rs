use std::collections::HashMap;

use async_trait::async_trait;
use jsonwebtoken::{Algorithm, DecodingKey, Validation, decode, decode_header};
use laravel::cache;
use laravel::config::Section;
use laravel::container::singleton;
use laravel::http::client;
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use crate::config::services::Firebase;
use crate::services::identity::{Identity, IdentityProvider};

/// Where Google publishes the keys Firebase signs ID tokens with.
const KEYS_URL: &str = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

/// Verifies Firebase Authentication ID tokens against Google's public keys.
pub struct FirebaseIdentity {
    project_id: Option<String>,
}

#[singleton(as = dyn IdentityProvider)]
async fn firebase(config: Section<Firebase>) -> laravel::Result<FirebaseIdentity> {
    Ok(FirebaseIdentity {
        project_id: config.project_id.clone(),
    })
}

#[derive(Clone, Serialize, Deserialize)]
struct SigningKey {
    n: String,
    e: String,
}

#[derive(Deserialize)]
struct KeySet {
    keys: Vec<Jwk>,
}

#[derive(Deserialize)]
struct Jwk {
    kid: String,
    n: String,
    e: String,
}

#[derive(Deserialize)]
struct Claims {
    sub: String,
    email: Option<String>,
    #[serde(default)]
    email_verified: bool,
    name: Option<String>,
}

#[async_trait]
impl IdentityProvider for FirebaseIdentity {
    async fn verify(&self, id_token: &str) -> laravel::Result<Option<Identity>> {
        let Some(project_id) = self.project_id.as_deref() else {
            return Err(laravel::Error::msg(
                "FIREBASE_PROJECT_ID is not set, so nobody can sign in.",
            ));
        };

        let Some(key_id) = decode_header(id_token).ok().and_then(|header| header.kid) else {
            return Ok(None);
        };
        let Some(key) = signing_keys().await?.remove(&key_id) else {
            return Ok(None);
        };
        let Ok(key) = DecodingKey::from_rsa_components(&key.n, &key.e) else {
            return Ok(None);
        };

        let mut validation = Validation::new(Algorithm::RS256);
        validation.set_audience(&[project_id]);
        validation.set_issuer(&[format!("https://securetoken.google.com/{project_id}")]);

        let Ok(token) = decode::<Claims>(id_token, &key, &validation) else {
            return Ok(None);
        };

        Ok(identity_of(token.claims))
    }
}

/// Only people whose email address the provider verified are let in, since access is granted by email.
fn identity_of(claims: Claims) -> Option<Identity> {
    let email = claims
        .email
        .filter(|_| claims.email_verified && !claims.sub.is_empty())?;

    Some(Identity {
        uid: Some(claims.sub),
        email,
        name: claims.name,
    })
}

async fn signing_keys() -> laravel::Result<HashMap<String, SigningKey>> {
    cache::remember("firebase:signing-keys", 1.hour(), async || {
        let response = client::get(KEYS_URL).timeout(5.seconds()).ensure_successful().await?;
        let keys: KeySet = response.json()?;

        Ok(keys
            .keys
            .into_iter()
            .map(|key| (key.kid, SigningKey { n: key.n, e: key.e }))
            .collect())
    })
    .await
}
