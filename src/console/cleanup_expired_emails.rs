use laravel::console::{Console, command};

use crate::services::EmailGeneratorService;

/// Deactivate expired generated email addresses.
#[command("emails:cleanup")]
pub async fn cleanup_expired_emails(console: &mut Console) -> laravel::Result<()> {
    let count = EmailGeneratorService::cleanup_expired().await?;
    console.info(format!("Deactivated {count} expired email(s)."));
    Ok(())
}
