use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("packs", |table| {
            table.integer("catalog_version").default(1);
            table.string("glow_colours").default("");
            table.text("theme").nullable();
            table.text("credits").nullable();
            table.text("release_notes").nullable();
            table.timestamp("published_at").nullable();
        })
        .await?;

    tx.schema()
        .alter("sprites", |table| {
            table.string("look").nullable();
        })
        .await?;

    tx.schema()
        .alter("users", |table| {
            table.integer("terms_version").nullable();
            table.timestamp("terms_accepted_at").nullable();
        })
        .await?;

    tx.schema()
        .create("pack_pictures", |table| {
            table.id();
            table.foreign_id("pack_id").constrained().cascade_on_delete();
            table.string("path");
            table.string("content_type");
            table.integer("width");
            table.integer("height");
            table.text("data");
            table.timestamps();

            table.unique(["pack_id", "path"]);
        })
        .await?;

    tx.schema()
        .create("pack_looks", |table| {
            table.id();
            table.foreign_id("pack_id").constrained().cascade_on_delete();
            table.string("key");
            table.json("names").default("{}");
            table.string("base").default("meadow");
            table.json("ground").default("{}");
            table.string("wallpaper").nullable();
            table.timestamps();

            table.unique(["pack_id", "key"]);
        })
        .await?;

    tx.schema()
        .create("pack_items", |table| {
            table.id();
            table.foreign_id("pack_id").constrained().cascade_on_delete();
            table.string("key");
            table.json("names").default("{}");
            table.string("kind");
            table.integer("price").default(0);
            table.integer("sell").default(0);
            table.integer("xp").default(0);
            table.integer("level").default(1);
            table.integer("grow_minutes").default(0);
            table.integer("regrow_minutes").default(0);
            table.boolean("turns").default(false);
            table.timestamps();

            table.unique(["pack_id", "key"]);
        })
        .await?;

    tx.schema()
        .create("pack_scenes", |table| {
            table.id();
            table.foreign_id("pack_id").constrained().cascade_on_delete();
            table.string("key");
            table.json("names").default("{}");
            table.string("backdrop").nullable();
            table.integer("art_top").default(0);
            table.integer("art_height").nullable();
            table.string("glow").default("");
            table.json("window").nullable();
            table.json("lights").default("[]");
            table.json("actors").default("[]");
            table.boolean("rain").default(false);
            table.timestamps();

            table.unique(["pack_id", "key"]);
        })
        .await
}
