use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("pack_landscapes", |table| {
            table.id();
            table.foreign_id("pack_id").constrained().cascade_on_delete();
            table.string("key");
            table.json("names").default("{}");
            table.string("moods").default("");
            table.boolean("by_day").default(false);
            table.json("moon").nullable();
            table.json("lamp").nullable();
            table.string("mist_rgb").default("#8a94b8");
            table.integer("mist_percent").default(100);
            table.integer("leaves").default(2);
            table.text("picture");
            table.text("map");
            table.timestamps();

            table.unique(["pack_id", "key"]);
        })
        .await?;

    tx.schema()
        .create("pack_thoughts", |table| {
            table.id();
            table.foreign_id("pack_id").constrained().cascade_on_delete();
            table.string("mood");
            table.json("texts").default("{}");
            table.string("landscape").nullable();
            table.timestamps();
        })
        .await
}
