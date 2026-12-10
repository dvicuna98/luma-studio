use std::collections::BTreeSet;

use laravel::model::update;
use laravel::time::Timestamp;
use serde_json::{Value, json};

use crate::models::{Pack, PackStatus, Sprite, User};
use crate::support::artwork;
use crate::support::catalog::Catalog;

/// What still keeps a pack from being exported or sent for review, in words for its creator.
pub fn problems(sprites: &[Sprite]) -> Vec<String> {
    if sprites.is_empty() {
        return vec!["The pack has no sprites yet.".to_string()];
    }

    let mut problems: Vec<String> = sprites.iter().filter_map(drawing_problem).collect();
    problems.extend(missing_companions(sprites));
    problems
}

fn drawing_problem(sprite: &Sprite) -> Option<String> {
    let name = &sprite.name;

    let Ok(artwork) = sprite.artwork() else {
        return Some(format!("\"{name}\" has a damaged drawing. Open it and save it again."));
    };
    if artwork.is_blank() {
        return Some(format!("\"{name}\" is empty."));
    }
    if let Some(frame) = artwork.blank_frame() {
        return Some(format!("Frame {frame} of \"{name}\" is empty."));
    }

    let key = sprite.slot.as_deref()?;
    let Some(slot) = Catalog::luma().slot(key) else {
        return Some(format!(
            "\"{name}\" is no longer a sprite of the launcher. Remove it and redesign the one that took its place."
        ));
    };
    if slot.width != sprite.width || slot.height != sprite.height {
        return Some(format!("\"{name}\" must be {}x{} pixels.", slot.width, slot.height));
    }

    (slot.frames != sprite.frames).then(|| format!("\"{name}\" must have {} frames.", slot.frames))
}

/// Redesigning one sprite of a group, such as a tree with and without fruit, calls for the others.
fn missing_companions(sprites: &[Sprite]) -> Vec<String> {
    let catalog = Catalog::luma();
    let drawn: BTreeSet<&str> = sprites.iter().filter_map(|sprite| sprite.slot.as_deref()).collect();
    let groups: BTreeSet<&str> = drawn
        .iter()
        .filter_map(|key| catalog.slot(key)?.group.as_deref())
        .collect();

    groups
        .into_iter()
        .flat_map(|group| catalog.group(group))
        .filter(|slot| !drawn.contains(slot.key.as_str()))
        .map(|slot| {
            format!(
                "\"{}\" is missing: it goes together with the rest of its set.",
                slot.label
            )
        })
        .collect()
}

pub async fn submit(mut pack: Pack) -> laravel::Result<Pack> {
    update!(pack {
        status: PackStatus::Submitted,
        submitted_at: laravel::now(),
        review_note: None::<String>,
        reviewed_at: None::<Timestamp>,
    })
    .await?;

    Ok(pack)
}

pub async fn withdraw(mut pack: Pack) -> laravel::Result<Pack> {
    update!(pack {
        status: PackStatus::Draft,
        submitted_at: None::<Timestamp>
    })
    .await?;

    Ok(pack)
}

pub async fn review(mut pack: Pack, approved: bool, note: Option<String>) -> laravel::Result<Pack> {
    let status = if approved {
        PackStatus::Approved
    } else {
        PackStatus::Rejected
    };

    update!(pack {
        status,
        review_note: note,
        reviewed_at: laravel::now()
    })
    .await?;

    Ok(pack)
}

/// The file a pack leaves the studio as.
pub fn export(pack: &Pack, author: &User, sprites: &[Sprite]) -> Value {
    json!({
        "format": "luma-studio-pack",
        "version": 2,
        "name": pack.name,
        "description": pack.description,
        "author": author.name,
        "status": pack.status,
        "sprites": sprites.iter().map(|sprite| {
            let frames = sprite.artwork().map(|artwork| artwork.frame_pixels()).unwrap_or_default();
            let holds = artwork::parse_holds(sprite.frames, &sprite.holds).unwrap_or_default();

            json!({
            "name": sprite.name,
            "slot": sprite.slot,
            "category": sprite.category,
            "width": sprite.width,
            "height": sprite.height,
            "palette": sprite.palette.split(',').filter(|colour| !colour.is_empty()).collect::<Vec<_>>(),
            // One drawing per frame, and how many milliseconds each is shown; a still has one frame.
            "frames": frames,
            "holds": holds,
        })}).collect::<Vec<_>>(),
    })
}
