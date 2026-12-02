use std::collections::HashMap;

use laravel::auth::Authenticated;
use laravel::config::Section;
use laravel::inertia::{self, Page, props};
use laravel::model::{ModelList, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::Serialize;

use crate::config::ImapConfig;
use crate::models::{GeneratedEmail, ReceivedEmail, User};
use crate::services::{EmailGeneratorService, ImapService};

#[derive(Serialize)]
struct AdminStats {
    total_users: u64,
    total_generated_emails: u64,
    active_generated_emails: u64,
    expired_generated_emails: u64,
    total_received_emails: u64,
    received_today: u64,
}

#[derive(Serialize)]
struct AdminUserRow {
    id: i64,
    name: String,
    email: String,
    is_admin: bool,
    created_at: Timestamp,
    generated_emails_count: u64,
    active_emails_count: u64,
}

#[derive(Serialize)]
struct AdminOwnerSummary {
    id: i64,
    name: String,
    email: String,
}

#[derive(Serialize)]
struct AdminGeneratedEmailRow {
    id: i64,
    email_address: String,
    is_active: bool,
    expires_at: Option<Timestamp>,
    created_at: Timestamp,
    received_emails_count: u64,
    unread_count: u64,
    user: Option<AdminOwnerSummary>,
}

#[derive(Serialize)]
struct AdminReceivedParentSummary {
    id: i64,
    email_address: String,
    user: Option<AdminOwnerSummary>,
}

#[derive(Serialize)]
struct AdminReceivedEmailRow {
    id: i64,
    generated_email_id: i64,
    from_address: String,
    from_name: Option<String>,
    subject: Option<String>,
    body_html: Option<String>,
    body_text: Option<String>,
    received_at: Timestamp,
    is_read: bool,
    generated_email: Option<AdminReceivedParentSummary>,
}

#[derive(Serialize)]
struct AdminImapConfig {
    host: String,
    username: String,
    domain: String,
    port: u16,
}

pub async fn index(imap_config: Section<ImapConfig>) -> laravel::Result<Page> {
    let (
        total_users,
        total_generated_emails,
        active_generated_emails,
        expired_generated_emails,
        total_received_emails,
        received_today,
    ) = laravel::task::try_join!(
        User::query().count(),
        GeneratedEmail::query().count(),
        GeneratedEmail::query().filter(GeneratedEmail::active()).count(),
        GeneratedEmail::query()
            .filter(
                GeneratedEmail::is_active.eq(false)
                    | (GeneratedEmail::expires_at.is_not_null()
                        & !GeneratedEmail::expires_at.is_future())
            )
            .count(),
        ReceivedEmail::query().count(),
        ReceivedEmail::query()
            .filter(ReceivedEmail::received_at.is_today())
            .count(),
    )?;

    let stats = AdminStats {
        total_users,
        total_generated_emails,
        active_generated_emails,
        expired_generated_emails,
        total_received_emails,
        received_today,
    };

    let users_page = User::query()
        .with_count(User::generated_emails)
        .order_by(User::created_at.desc())
        .order_by(User::id.desc())
        .paginate(15)
        .page_name("users_page")
        .await?
        .with_query_string();

    let mut active_by_user: HashMap<i64, u64> = HashMap::new();
    if !users_page.items().is_empty() {
        let active_user_ids = GeneratedEmail::query()
            .filter(
                GeneratedEmail::user_id.is_in(users_page.items().keys()) & GeneratedEmail::active(),
            )
            .pluck(GeneratedEmail::user_id)
            .await?;

        for uid in active_user_ids {
            *active_by_user.entry(uid).or_default() += 1;
        }
    }

    let users = users_page.map(|u| {
        let total = u.generated_emails.count();
        let active = active_by_user.get(&u.id).copied().unwrap_or(0);
        AdminUserRow {
            id: u.id,
            name: u.name,
            email: u.email,
            is_admin: u.is_admin,
            created_at: u.created_at,
            generated_emails_count: total,
            active_emails_count: active,
        }
    });

    let emails_page = GeneratedEmail::query()
        .with(GeneratedEmail::user)
        .with_count(GeneratedEmail::received_emails)
        .order_by(GeneratedEmail::created_at.desc())
        .order_by(GeneratedEmail::id.desc())
        .paginate(15)
        .page_name("emails_page")
        .await?
        .with_query_string();

    let mut unread_by_email: HashMap<i64, u64> = HashMap::new();
    if !emails_page.items().is_empty() {
        let unread_ids = ReceivedEmail::query()
            .filter(
                ReceivedEmail::generated_email_id.is_in(emails_page.items().keys())
                    & ReceivedEmail::is_read.eq(false),
            )
            .pluck(ReceivedEmail::generated_email_id)
            .await?;

        for eid in unread_ids {
            *unread_by_email.entry(eid).or_default() += 1;
        }
    }

    let generated_emails = emails_page.map(|e| {
        let received_count = e.received_emails.count();
        let unread = unread_by_email.get(&e.id).copied().unwrap_or(0);
        let owner = e.user.try_loaded().map(|u| AdminOwnerSummary {
            id: u.id,
            name: u.name.clone(),
            email: u.email.clone(),
        });

        AdminGeneratedEmailRow {
            id: e.id,
            email_address: e.email_address,
            is_active: e.is_active,
            expires_at: e.expires_at,
            created_at: e.created_at,
            received_emails_count: received_count,
            unread_count: unread,
            user: owner,
        }
    });

    let logs_page = ReceivedEmail::query()
        .with(ReceivedEmail::generated_email.with(GeneratedEmail::user))
        .order_by(ReceivedEmail::received_at.desc())
        .order_by(ReceivedEmail::id.desc())
        .paginate(15)
        .page_name("logs_page")
        .await?
        .with_query_string();

    let received_emails = logs_page.map(|log| {
        let parent = log.generated_email.try_loaded().map(|ge| {
            let owner = ge.user.try_loaded().map(|u| AdminOwnerSummary {
                id: u.id,
                name: u.name.clone(),
                email: u.email.clone(),
            });
            AdminReceivedParentSummary {
                id: ge.id,
                email_address: ge.email_address.clone(),
                user: owner,
            }
        });

        AdminReceivedEmailRow {
            id: log.id,
            generated_email_id: log.generated_email_id,
            from_address: log.from_address,
            from_name: log.from_name,
            subject: log.subject,
            body_html: log.body_html,
            body_text: log.body_text,
            received_at: log.received_at,
            is_read: log.is_read,
            generated_email: parent,
        }
    });

    let imap_summary = AdminImapConfig {
        host: imap_config.host.clone(),
        username: imap_config.username.clone(),
        domain: imap_config.domain.clone(),
        port: imap_config.port,
    };

    Ok(inertia::render(
        "Admin/Dashboard",
        props! {
            stats => stats,
            users => users,
            generatedEmails => generated_emails,
            receivedEmails => received_emails,
            imapConfig => imap_summary,
        },
    ))
}

pub async fn toggle_admin(
    Authenticated(current_user): Authenticated<User>,
    mut user: User,
) -> laravel::Result<Redirect> {
    if user.id == current_user.id {
        inertia::flash("error", "You cannot change your own admin role.")?;
        return Ok(Redirect::back());
    }

    let next_admin = !user.is_admin;
    update!(user { is_admin: next_admin }).await?;

    let status = if user.is_admin {
        "promoted to Admin"
    } else {
        "demoted to Regular User"
    };

    inertia::flash("success", format!("User {} has been {status}.", user.name))?;

    Ok(Redirect::back())
}

pub async fn delete_user(
    Authenticated(current_user): Authenticated<User>,
    user: User,
) -> laravel::Result<Redirect> {
    if user.id == current_user.id {
        inertia::flash("error", "You cannot delete your own account from admin panel.")?;
        return Ok(Redirect::back());
    }

    let name = user.name.clone();
    user.delete().await?;

    inertia::flash(
        "success",
        format!("User {name} and all associated emails have been deleted."),
    )?;

    Ok(Redirect::back())
}

pub async fn delete_generated_email(generated_email: GeneratedEmail) -> laravel::Result<Redirect> {
    let address = generated_email.email_address.clone();
    generated_email.delete().await?;

    inertia::flash("success", format!("Email address {address} deleted."))?;

    Ok(Redirect::back())
}

pub async fn delete_received_email(received_email: ReceivedEmail) -> laravel::Result<Redirect> {
    received_email.delete().await?;
    inertia::flash("success", "Received email record deleted.")?;

    Ok(Redirect::back())
}

pub async fn sync_imap(imap_config: Section<ImapConfig>) -> laravel::Result<Redirect> {
    match ImapService::fetch_new_emails(&imap_config).await {
        Ok(fetched) => {
            inertia::flash(
                "success",
                format!("IMAP Sync complete! {} new email(s) fetched.", fetched.len()),
            )?;
        }
        Err(err) => {
            inertia::flash("error", format!("IMAP Sync failed: {err}"))?;
        }
    }

    Ok(Redirect::back())
}

pub async fn cleanup_expired() -> laravel::Result<Redirect> {
    let count = EmailGeneratorService::cleanup_expired().await?;
    inertia::flash(
        "success",
        format!("Cleanup complete! {count} expired email(s) deactivated."),
    )?;

    Ok(Redirect::back())
}
