//! What a pack holds besides its drawings: looks for the island, new things for its store, whole
//! scenes, and the pictures they use. Each belongs to one pack and goes with it.

use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::Pack;

/// A look for the island: its names by language, how it behaves, its ground colours, its wallpaper.
#[model]
pub struct PackLook {
    pub id: u64,
    pub pack_id: u64,
    pub key: String,
    pub names: serde_json::Value,
    #[default]
    pub base: String,
    #[default]
    pub ground: serde_json::Value,
    /// The path of one of the pack's pictures.
    pub wallpaper: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub pack: BelongsTo<Pack>,
}

/// A new thing for the island's store, with what it costs and gives.
#[model]
pub struct PackItem {
    pub id: u64,
    pub pack_id: u64,
    pub key: String,
    pub names: serde_json::Value,
    pub kind: String,
    pub price: u32,
    pub sell: u32,
    pub xp: u32,
    pub level: u32,
    pub grow_minutes: u32,
    pub regrow_minutes: u32,
    pub turns: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub pack: BelongsTo<Pack>,
}

impl PackItem {
    /// The drawings an item of this kind needs, by stage.
    pub fn stages(kind: &str) -> &'static [&'static str] {
        match kind {
            "decor" => &["icon", "ripe"],
            _ => &["icon", "growing", "ripe"],
        }
    }
}

/// A whole environment for the living scene.
#[model]
pub struct PackScene {
    pub id: u64,
    pub pack_id: u64,
    pub key: String,
    pub names: serde_json::Value,
    /// The path of one of the pack's pictures.
    pub backdrop: Option<String>,
    #[default]
    pub art_top: u32,
    pub art_height: Option<u32>,
    /// Backdrop colours that stay bright at night, as `#rrggbb` separated by commas.
    #[default]
    pub glow: String,
    pub window: Option<serde_json::Value>,
    #[default]
    pub lights: serde_json::Value,
    #[default]
    pub actors: serde_json::Value,
    #[default]
    pub rain: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub pack: BelongsTo<Pack>,
}

/// A picture a pack carries: a wallpaper or a scene's backdrop, kept as base64.
#[model]
pub struct PackPicture {
    pub id: u64,
    pub pack_id: u64,
    pub path: String,
    pub content_type: String,
    pub width: u32,
    pub height: u32,
    #[serde(skip)]
    pub data: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub pack: BelongsTo<Pack>,
}
