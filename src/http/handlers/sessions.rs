use laravel::auth::Auth;
use laravel::config::Section;
use laravel::inertia::{self, Inertia, props};
use laravel::prelude::*;
use laravel::session::Session;
use laravel::validation::invalid;

use crate::actions;
use crate::actions::visitors;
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

/// Where the studio asks who you are. An open studio has no accounts: its way in is on the front page.
#[laravel::auth::page(login)]
pub async fn create(studio: Section<Studio>) -> Response {
    if !studio.accounts {
        return redirect!(home::show).into_response();
    }

    inertia::render("Login", props! { devLogin => dev_sessions::is_enabled(&studio) }).into_response()
}

/// Signs `user` in, and hands them what they made as a visitor while the studio was open.
pub async fn welcome(auth: &Auth<User>, session: &Session, user: &User) -> laravel::Result<()> {
    let visitor = session.pull::<u64>(visitors::SESSION_KEY);
    auth.login(user).await?;

    if let Some(visitor) = visitor {
        visitors::adopt(visitor, user).await?;
    }

    Ok(())
}

pub async fn store(
    auth: Auth<User>,
    identities: Inject<dyn IdentityProvider>,
    session: Session,
    Valid(credential): Valid<Credential>,
) -> laravel::Result<Redirect> {
    let Some(identity) = identities.verify(&credential.id_token).await? else {
        invalid!(id_token => "We could not confirm your sign-in. Please try again.");
    };

    let user = actions::sign_in(&identity).await?;
    welcome(&auth, &session, &user).await?;

    Ok(redirect!(home::show))
}

pub async fn destroy(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();

    Ok(redirect!(create))
}
