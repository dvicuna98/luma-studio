use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::actions::role_for;
use crate::models::{Invite, User};

#[laravel::input]
#[validate(authenticated)]
pub struct NewInvite {
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(Invite::email))]
    pub email: String,
    #[validate(max_length(120), not_regex(r"[<>]"))]
    pub note: Option<String>,
}

pub async fn index() -> laravel::Result<Page> {
    let invites = Invite::query().order_by(Invite::email.asc()).get().await?;
    let users = User::query()
        .order_by(User::created_at.desc())
        .order_by(User::id.desc())
        .limit(200)
        .get()
        .await?;

    Ok(inertia::render("Admin/Invites", props! { invites, users }))
}

pub async fn store(
    Authenticated(admin): Authenticated<User>,
    Valid(new): Valid<NewInvite>,
) -> laravel::Result<Redirect> {
    let invite = create!(Invite {
        email: new.email,
        note: new.note,
        invited_by: admin.id
    })
    .await?;

    refresh_role(&invite.email).await?;
    inertia::flash("toast", "Invitation added.")?;

    Ok(redirect!(index))
}

pub async fn destroy(invite: Invite) -> laravel::Result<Redirect> {
    let email = invite.email.clone();

    invite.delete().await?;
    refresh_role(&email).await?;

    Ok(redirect!(index))
}

/// Applies a changed invitation to an account that already exists.
async fn refresh_role(email: &str) -> laravel::Result<()> {
    if let Some(mut user) = User::first_where(User::email.eq(email)).await? {
        update!(user {
            role: role_for(email).await?
        })
        .await?;
    }

    Ok(())
}
