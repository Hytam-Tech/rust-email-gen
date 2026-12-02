use std::collections::HashMap;

use laravel::auth::Authenticated;
use laravel::config::Section;
use laravel::inertia::{self, Page, props};
use laravel::model::ModelList;
use laravel::time::Timestamp;
use serde::Serialize;

use crate::config::ImapConfig;
use crate::models::{GeneratedEmail, ReceivedEmail, User};
use crate::services::ImapService;

#[derive(Serialize)]
pub struct DashboardEmail {
    pub id: i64,
    pub user_id: i64,
    pub email_address: String,
    pub local_part: String,
    pub is_active: bool,
    pub expires_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    pub received_emails_count: u64,
    pub unread_count: u64,
}

#[laravel::auth::page(home)]
pub async fn index(
    Authenticated(user): Authenticated<User>,
    imap_config: Section<ImapConfig>,
) -> laravel::Result<Page> {
    ImapService::sync_if_configured_throttled(&imap_config, 4).await;

    let emails = GeneratedEmail::query()
        .filter(GeneratedEmail::user_id.eq(user.id) & GeneratedEmail::active())
        .with_count(GeneratedEmail::received_emails)
        .order_by(GeneratedEmail::created_at.desc())
        .order_by(GeneratedEmail::id.desc())
        .get()
        .await?;

    let mut unread_by_email: HashMap<i64, u64> = HashMap::new();
    if !emails.is_empty() {
        let unread_rows = ReceivedEmail::query()
            .filter(
                ReceivedEmail::generated_email_id.is_in(emails.keys())
                    & ReceivedEmail::is_read.eq(false),
            )
            .pluck(ReceivedEmail::generated_email_id)
            .await?;

        for email_id in unread_rows {
            *unread_by_email.entry(email_id).or_default() += 1;
        }
    }

    let generated_emails: Vec<DashboardEmail> = emails
        .into_iter()
        .map(|email| {
            let total = email.received_emails.count();
            let unread = unread_by_email.get(&email.id).copied().unwrap_or(0);
            DashboardEmail {
                id: email.id,
                user_id: email.user_id,
                email_address: email.email_address,
                local_part: email.local_part,
                is_active: email.is_active,
                expires_at: email.expires_at,
                created_at: email.created_at,
                updated_at: email.updated_at,
                received_emails_count: total,
                unread_count: unread,
            }
        })
        .collect();

    Ok(inertia::render(
        "Dashboard",
        props! {
            generatedEmails => generated_emails,
            maxEmails => imap_config.email_max_per_user,
            domain => imap_config.domain.clone(),
        },
    ))
}
