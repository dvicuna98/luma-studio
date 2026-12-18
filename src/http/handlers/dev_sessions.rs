//! Signing in with just an email address, for developing without a Firebase project.

use laravel::auth::Auth;
use laravel::config::Section;
use laravel::prelude::*;
use laravel::session::Session;

use crate::actions;
use crate::config::services::Studio;
use crate::http::handlers::{home, sessions};
use crate::models::User;
use crate::services::identity::Identity;

#[laravel::input]
#[validate(anyone)]
pub struct DevCredential {
    #[transform(lowercase)]
    #[validate(required, email, max_length(255))]
    pub email: String,
}

pub fn is_enabled(studio: &Studio) -> bool {
    studio.dev_login && laravel::config().app.env.is_local()
}

pub async fn store(
    auth: Auth<User>,
    studio: Section<Studio>,
    session: Session,
    Valid(credential): Valid<DevCredential>,
) -> laravel::Result<Redirect> {
    laravel::abort_unless(is_enabled(&studio), 404)?;

    let identity = Identity {
        uid: None,
        email: credential.email,
        name: None,
    };
    let user = actions::sign_in(&identity).await?;
    sessions::welcome(&auth, &session, &user).await?;

    Ok(redirect!(home::show))
}
