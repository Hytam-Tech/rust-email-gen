use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("generated_emails", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("email_address").unique();
            table.string("local_part");
            table.boolean("is_active").default(true);
            table.timestamp("expires_at").nullable();
            table.timestamps();

            table.index(["email_address", "is_active"]);
            table.index("expires_at");
        })
        .await
}
