mod handle_inertia_requests;

use laravel::auth::Auth;
use laravel::http::{Next, middleware};
use laravel::inertia;
use laravel::prelude::*;

use crate::actions::visitors;
use crate::config::services;
use crate::http::handlers::sessions;
use crate::models::User;

pub use handle_inertia_requests::HandleInertiaRequests;

/// Lets only the owners of the studio through.
#[middleware]
pub async fn ensure_admin(request: Request, next: Next) -> laravel::Result<Response> {
    let admin = request.user::<User>().await?.is_some_and(|user| user.is_admin());
    laravel::abort_unless(admin, 403)?;

    Ok(next.run(request).await)
}

/// Guards what only exists where the studio has accounts: signing in, sending packs for review,
/// publishing them and the owners' pages. In an open studio none of it is there.
#[middleware]
pub async fn accounts(request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(services::accounts(), 404)?;

    Ok(next.run(request).await)
}

/// Where the studio has accounts, someone who came in as a visitor while it was open signs in like
/// anyone else. Their session ends here, and remembers who they were so that what they made goes
/// to the account they sign in with.
#[middleware]
pub async fn members(auth: Auth<User>, request: Request, next: Next) -> laravel::Result<Response> {
    if !services::accounts() {
        return Ok(next.run(request).await);
    }
    let Some(visitor) = request.user::<User>().await?.filter(User::is_visitor) else {
        return Ok(next.run(request).await);
    };

    // Signing out empties the session, so the visitor is noted after it.
    auth.logout().await?;
    request.session()?.put(visitors::SESSION_KEY, visitor.id);
    inertia::flash(
        "toast",
        "The studio now asks you to sign in. What you made comes with you.",
    )?;

    Ok(redirect!(sessions::create).into_response())
}
