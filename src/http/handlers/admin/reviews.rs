use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::actions;
use crate::http::handlers::packs::{PackContent, PackSummary};
use crate::models::{Pack, PackStatus, User};

#[laravel::input]
#[validate(authenticated)]
pub struct Verdict {
    #[validate(required, one_of("approve", "reject"))]
    pub decision: String,
    #[validate(max_length(250), not_regex(r"[<>]"))]
    pub note: Option<String>,
}

pub async fn index() -> laravel::Result<Page> {
    let waiting = summaries(PackStatus::Submitted).await?;
    let approved = summaries(PackStatus::Approved).await?;
    let rejected = summaries(PackStatus::Rejected).await?;

    Ok(inertia::render(
        "Admin/Reviews/Index",
        props! { waiting, approved, rejected },
    ))
}

async fn summaries(status: PackStatus) -> laravel::Result<Vec<PackSummary>> {
    let packs = Pack::query()
        .filter(Pack::status.eq(status))
        .with(Pack::user)
        .with_count(Pack::sprites)
        .order_by(Pack::submitted_at.asc())
        .order_by(Pack::id.asc())
        .limit(100)
        .get()
        .await?;

    Ok(packs
        .iter()
        .map(|pack| PackSummary::of(pack, pack.sprites.count(), Some(&pack.user)))
        .collect())
}

pub async fn show(pack: Pack) -> laravel::Result<Page> {
    let author = User::find_or_fail(pack.user_id).await?;
    let parts = actions::packs::PackParts::of(&pack).await?;
    let problems = actions::packs::problems(&pack, &parts);
    let summary = PackSummary::of(&pack, parts.sprites.len() as u64, Some(&author));
    let content = PackContent::of(&pack, &parts);
    let sprites = parts.sprites;

    Ok(inertia::render(
        "Admin/Reviews/Show",
        props! { pack => summary, sprites, problems, content },
    ))
}

pub async fn update(pack: Pack, Valid(verdict): Valid<Verdict>) -> laravel::Result<Redirect> {
    laravel::abort_unless(pack.status == PackStatus::Submitted, 409)?;

    let approved = verdict.decision == "approve";
    if !approved && verdict.note.is_none() {
        invalid!(note => "Tell the creator what to change.");
    }

    actions::packs::review(pack, approved, verdict.note).await?;
    inertia::flash("toast", if approved { "Pack approved." } else { "Pack sent back." })?;

    Ok(redirect!(index))
}
