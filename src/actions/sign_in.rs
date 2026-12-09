use laravel::model::{create, update};
use laravel::str;

use crate::config::services::Studio;
use crate::models::{Invite, Role, User};
use crate::services::identity::Identity;

/// Finds or creates the account behind a verified identity and brings its role up to date.
pub async fn sign_in(identity: &Identity) -> laravel::Result<User> {
    let email = identity.email.trim().to_lowercase();
    let role = role_for(&email).await?;
    let name = identity.name.clone().unwrap_or_else(|| name_from(&email));

    let Some(mut user) = find(identity, &email).await? else {
        return create!(User {
            name,
            email,
            firebase_uid: identity.uid.clone(),
            role,
            email_verified_at: laravel::now(),
            password: str::random(40),
        })
        .await;
    };

    let firebase_uid = identity.uid.clone().or(user.firebase_uid.clone());
    update!(user { role, firebase_uid }).await?;

    Ok(user)
}

/// The role an email address is entitled to right now.
pub async fn role_for(email: &str) -> laravel::Result<Role> {
    let config = laravel::config();
    let studio = config.section::<Studio>();

    if studio.is_admin(email) {
        return Ok(Role::Admin);
    }
    if studio.open_signup || Invite::first_where(Invite::email.eq(email)).await?.is_some() {
        return Ok(Role::Creator);
    }

    Ok(Role::Guest)
}

async fn find(identity: &Identity, email: &str) -> laravel::Result<Option<User>> {
    if let Some(uid) = &identity.uid
        && let Some(user) = User::first_where(User::firebase_uid.eq(uid)).await?
    {
        return Ok(Some(user));
    }

    User::first_where(User::email.eq(email)).await
}

fn name_from(email: &str) -> String {
    email.split('@').next().unwrap_or(email).to_string()
}
