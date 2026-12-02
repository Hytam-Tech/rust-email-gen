use laravel::db::seeder;
use laravel::model::create;

use crate::models::User;

#[seeder]
pub async fn admin() -> laravel::Result<()> {
    User::update_or_create(
        User::email.eq("admin@example.com"),
        create!(User {
            name: "Super Admin",
            password: "password",
            is_admin: true,
            email_verified_at: laravel::now(),
            ..
        }),
    )
    .await?;

    Ok(())
}

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    admin().await?;

    User::first_or_create(
        User::email.eq("test@example.com"),
        create!(User {
            name: "Test User",
            password: "password",
            is_admin: false,
            email_verified_at: laravel::now(),
            ..
        }),
    )
    .await?;

    Ok(())
}
