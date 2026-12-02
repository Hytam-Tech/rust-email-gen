use laravel::config::Section;
use laravel::console::{Console, command};

use crate::config::ImapConfig;
use crate::services::ImapService;

/// Test connection to the cPanel IMAP server.
#[command("emails:test-connection")]
pub async fn test_imap_connection(
    console: &mut Console,
    imap_config: Section<ImapConfig>,
) -> laravel::Result<u8> {
    console.info(format!(
        "Testing IMAP connection to {}:{}...",
        imap_config.host, imap_config.port
    ));
    console.line(format!("Username: {}", imap_config.username));
    console.line(format!("Encryption: {}", imap_config.encryption));

    let result = ImapService::test_connection(&imap_config).await;

    if result.success {
        console.success("IMAP Connection SUCCESSFUL!");
        console.line(format!(
            "Mailbox: {}",
            result.mailbox.as_deref().unwrap_or("INBOX")
        ));
        console.line(format!("Total Messages: {}", result.messages));
        console.line(format!("Recent Messages: {}", result.recent));
        Ok(0)
    } else {
        console.error("IMAP Connection FAILED!");
        console.error(format!(
            "Error details: {}",
            result.error.as_deref().unwrap_or("Unknown error")
        ));
        Ok(1)
    }
}
