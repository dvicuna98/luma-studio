use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("messages", |table| {
            table.id();
            table.string("kind");
            table.string("status").default("open");
            table.foreign_id("user_id").nullable().constrained().null_on_delete();
            table.string("name").nullable();
            table.string("email").nullable();
            table.string("subject");
            table.text("body");
            table.text("steps").nullable();
            table.string("link").nullable();
            table.timestamps();

            table.index(["status", "created_at"]);
        })
        .await
}
