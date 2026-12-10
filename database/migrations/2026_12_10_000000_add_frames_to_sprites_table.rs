use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("sprites", |table| {
            table.integer("frames").default(1);
            table.string("holds").default("0");
        })
        .await
}
