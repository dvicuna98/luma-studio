//! A pack's thoughts: lines whoever sits before a landscape may say, each about a mood.

use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::Value;

use crate::http::handlers::pack_looks::names;
use crate::models::{Pack, PackLandscape, PackPolicy, PackThought, User};
use crate::support::point_of_view::{MAX_THOUGHTS, MOODS, fits};

#[laravel::input]
#[validate(authenticated)]
pub struct ThoughtForm {
    #[validate(required, max_length(20))]
    pub mood: String,
    #[validate(required, max_length(80), not_regex(r"[<>]"))]
    pub text: String,
    #[validate(max_length(80), not_regex(r"[<>]"))]
    pub text_es: Option<String>,
    /// The key of the pack's landscape it is written for.
    #[validate(max_length(24))]
    pub landscape: Option<String>,
}

/// The form's texts and landscape, once they are ones the launcher takes.
async fn checked(pack: &Pack, form: &ThoughtForm) -> laravel::Result<(Value, Option<String>)> {
    if !MOODS.contains(&form.mood.as_str()) {
        invalid!(mood => "Choose a mood from the list.");
    }
    if !fits(form.text.trim()) {
        invalid!(text => "A phrase has at most 80 characters.");
    }
    if form.text_es.as_deref().is_some_and(|text| !fits(text.trim())) {
        invalid!(text_es => "A phrase has at most 80 characters.");
    }
    let landscape = form.landscape.clone().filter(|key| !key.is_empty());
    if let Some(key) = landscape.as_deref()
        && !pack.landscapes().filter(PackLandscape::key.eq(key)).exists().await?
    {
        invalid!(landscape => "The pack has no landscape of this name.");
    }

    Ok((names(&form.text, form.text_es.as_deref()), landscape))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    Valid(form): Valid<ThoughtForm>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;

    if pack.thoughts().count().await? >= MAX_THOUGHTS {
        invalid!(text => format!("A pack has at most {MAX_THOUGHTS} phrases."));
    }
    let (texts, landscape) = checked(&pack, &form).await?;

    create!(PackThought {
        pack: &pack,
        mood: form.mood,
        texts,
        landscape,
    })
    .await?;

    Ok(Redirect::back())
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    mut thought: PackThought,
    Valid(form): Valid<ThoughtForm>,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(thought.pack_id == pack.id, 404)?;

    let (texts, landscape) = checked(&pack, &form).await?;

    update!(thought {
        mood: form.mood,
        texts,
        landscape,
    })
    .await?;

    Ok(Redirect::back())
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    pack: Pack,
    thought: PackThought,
) -> laravel::Result<Redirect> {
    user.authorize(PackPolicy::update, &pack).await?;
    laravel::abort_unless(thought.pack_id == pack.id, 404)?;

    thought.delete().await?;

    Ok(Redirect::back())
}
