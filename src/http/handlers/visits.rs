//! Opening the studio without an account, where it has none.

use laravel::auth::Auth;
use laravel::inertia;
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};

use crate::actions;
use crate::config::services;
use crate::http::handlers::home;
use crate::models::User;

/// How many new corners of the studio one address may open in a day. Each is a row kept for good, so
/// the door is narrow; the route is throttled as well.
const DAILY: u32 = 20;

/// Gives whoever asks a corner of the studio of their own, kept for their browser.
pub async fn store(auth: Auth<User>, request: Request) -> laravel::Result<Redirect> {
    laravel::abort_if(services::accounts(), 404)?;

    if auth.check().await? {
        return Ok(redirect!(home::show));
    }

    let ip = request.ip();
    if rate_limit::attempt(&format!("visits:day:{ip}"), Limit::per_day(DAILY))
        .await?
        .is_err()
    {
        inertia::flash(
            "error",
            "The studio was opened many times from here today. Please try again tomorrow.",
        )?;
        return Ok(Redirect::back());
    }

    let visitor = actions::visitors::arrive().await?;
    // Nothing else tells this person apart, so their browser is remembered for as long as a cookie may last.
    auth.login(&visitor).remember(true).await?;

    Ok(redirect!(home::show))
}
