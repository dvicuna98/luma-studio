use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("invites", |table| {
            table.id();
            table.string("email").unique();
            table.string("note").nullable();
            table.foreign_id("invited_by").references("users").cascade_on_delete();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("packs", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("name");
            table.string("description").nullable();
            table.string("status").default("draft");
            table.string("review_note").nullable();
            table.timestamp("submitted_at").nullable();
            table.timestamp("reviewed_at").nullable();
            table.timestamps();

            table.index(["status", "submitted_at"]);
        })
        .await?;

    tx.schema()
        .create("sprites", |table| {
            table.id();
            table.foreign_id("pack_id").constrained().cascade_on_delete();
            table.string("name");
            table.string("slot").nullable();
            table.string("category");
            table.integer("width");
            table.integer("height");
            table.text("palette");
            table.text("pixels");
            table.timestamps();

            table.unique(["pack_id", "name"]);
        })
        .await
}
