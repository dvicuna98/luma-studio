//! Signing in with just an email address, for developing without a Firebase project.

use laravel::auth::Auth;
use laravel::config::Section;
use laravel::prelude::*;

use crate::actions;
use crate::config::services::Studio;
use crate::http::handlers::home;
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
    Valid(credential): Valid<DevCredential>,
) -> laravel::Result<Redirect> {
    laravel::abort_unless(is_enabled(&studio), 404)?;

    let identity = Identity {
        uid: None,
        email: credential.email,
        name: None,
    };
    let user = actions::sign_in(&identity).await?;
    auth.login(&user).await?;

    Ok(redirect!(home::show))
}
