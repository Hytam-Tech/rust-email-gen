use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("received_emails", |table| {
            table.id();
            table
                .foreign_id("generated_email_id")
                .constrained()
                .cascade_on_delete();
            table.string("message_id").nullable().unique();
            table.string("from_address");
            table.string("from_name").nullable();
            table.string("subject").nullable();
            table.long_text("body_html").nullable();
            table.long_text("body_text").nullable();
            table.timestamp("received_at");
            table.boolean("is_read").default(false);
            table.timestamps();

            table.index("generated_email_id");
            table.index("received_at");
        })
        .await
}
