use laravel::config::Section;
use laravel::console::{Console, command};

use crate::config::ImapConfig;
use crate::services::ImapService;

/// Fetch new emails from IMAP server.
#[command("emails:fetch")]
pub async fn fetch_emails(
    console: &mut Console,
    imap_config: Section<ImapConfig>,
) -> laravel::Result<u8> {
    console.info("Connecting to IMAP server...");

    if !imap_config.is_configured() {
        console.error("IMAP is not configured in .env (set IMAP_HOST, IMAP_USERNAME, IMAP_PASSWORD).");
        return Ok(1);
    }

    match ImapService::fetch_new_emails(&imap_config).await {
        Ok(fetched) => {
            console.success(format!("Fetched {} new email(s).", fetched.len()));
            Ok(0)
        }
        Err(err) => {
            console.error(format!("Failed to fetch emails from IMAP server: {err}"));
            Ok(1)
        }
    }
}
