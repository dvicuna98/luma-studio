use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::Pack;
use crate::support::artwork::{Artwork, ArtworkError};

/// One drawing of a pack: either a redesign of a launcher sprite (`slot`) or a new item. One that moves
/// keeps its `frames` one after the other in `pixels`, and how long each is shown in `holds`.
#[model]
pub struct Sprite {
    pub id: u64,
    pub pack_id: u64,
    pub name: String,
    pub slot: Option<String>,
    pub category: String,
    pub width: u32,
    pub height: u32,
    pub palette: String,
    pub pixels: String,
    pub frames: u32,
    pub holds: String,
    /// The look this drawing is for (`snow`, or one of the pack's looks); none for every look.
    pub look: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub pack: BelongsTo<Pack>,
}

impl Sprite {
    pub fn artwork(&self) -> Result<Artwork, ArtworkError> {
        Artwork::parse(self.width, self.height, self.frames, &self.palette, &self.pixels)
    }
}

#[factory(Sprite)]
pub struct SpriteFactory;

impl SpriteFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Sprite> {
        create!(Sprite {
            pack: Pack::factory(),
            name: "Lamp post",
            category: "decor",
            width: 2,
            height: 2,
            palette: "#ffcc00",
            pixels: "01010101",
            frames: 1u32,
            holds: "0",
        })
    }

    pub fn blank(self) -> Self {
        self.state(|sprite, _| sprite.pixels("00000000"))
    }
}
