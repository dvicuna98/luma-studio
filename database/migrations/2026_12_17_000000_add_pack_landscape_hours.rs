use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("pack_landscape_hours", |table| {
            table.id();
            table
                .foreign_id("pack_landscape_id")
                .unique()
                .constrained()
                .cascade_on_delete();
            table.json("moon").nullable();
            table.json("lamp").nullable();
            table.string("mist_rgb").default("#8a94b8");
            table.integer("mist_percent").default(100);
            table.integer("leaves").default(2);
            table.text("picture");
            table.text("map");
            table.timestamps();
        })
        .await
}
