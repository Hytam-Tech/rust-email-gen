use laravel::console::{Console, command};
use laravel::model::update;

use crate::models::User;

/// Promote a user to Super Admin.
#[command("admin:promote")]
pub async fn promote_admin(
    /// The email address of the user to promote.
    email: String,
    console: &mut Console,
) -> laravel::Result<u8> {
    let normalized = email.trim().to_lowercase();
    let Some(mut user) = User::first_where(User::email.eq(&normalized)).await? else {
        console.error(format!("User with email {email} not found!"));
        return Ok(1);
    };

    update!(user { is_admin: true }).await?;

    console.success(format!(
        "User {} ({}) is now a Super Admin!",
        user.name, user.email
    ));

    Ok(0)
}
