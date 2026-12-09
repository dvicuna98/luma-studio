use laravel::auth::Auth;
use laravel::config::Section;
use laravel::inertia::{self, Inertia, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::actions;
use crate::config::services::Studio;
use crate::http::handlers::{dev_sessions, home};
use crate::models::User;
use crate::services::identity::IdentityProvider;

#[laravel::input]
#[validate(anyone)]
pub struct Credential {
    #[validate(required, max_length(4096))]
    pub id_token: String,
}

#[laravel::auth::page(login)]
pub async fn create(studio: Section<Studio>) -> Page {
    inertia::render("Login", props! { devLogin => dev_sessions::is_enabled(&studio) })
}

pub async fn store(
    auth: Auth<User>,
    identities: Inject<dyn IdentityProvider>,
    Valid(credential): Valid<Credential>,
) -> laravel::Result<Redirect> {
    let Some(identity) = identities.verify(&credential.id_token).await? else {
        invalid!(id_token => "We could not confirm your sign-in. Please try again.");
    };

    let user = actions::sign_in(&identity).await?;
    auth.login(&user).await?;

    Ok(redirect!(home::show))
}

pub async fn destroy(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();

    Ok(redirect!(create))
}
