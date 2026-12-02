use laravel::auth::Authenticated;
use laravel::config::Section;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use serde_json::{Value, json};

use crate::config::ImapConfig;
use crate::models::{GeneratedEmail, GeneratedEmailPolicy, ReceivedEmail, User};
use crate::services::ImapService;

pub async fn index(
    Authenticated(user): Authenticated<User>,
    generated_email: GeneratedEmail,
    imap_config: Section<ImapConfig>,
) -> laravel::Result<Page> {
    user.authorize(GeneratedEmailPolicy::view, &generated_email)
        .await?;

    ImapService::sync_if_configured_throttled(&imap_config, 4).await;

    let received_emails = ReceivedEmail::query()
        .filter(ReceivedEmail::generated_email_id.eq(generated_email.id))
        .order_by(ReceivedEmail::received_at.desc())
        .order_by(ReceivedEmail::id.desc())
        .paginate(20)
        .await?;

    Ok(inertia::render(
        "Inbox",
        props! {
            generatedEmail => generated_email,
            receivedEmails => received_emails,
        },
    ))
}

pub async fn show(
    Authenticated(user): Authenticated<User>,
    generated_email: GeneratedEmail,
    mut received_email: ReceivedEmail,
) -> laravel::Result<Page> {
    user.authorize(GeneratedEmailPolicy::view, &generated_email)
        .await?;

    if received_email.generated_email_id != generated_email.id {
        laravel::abort!(404);
    }

    if !received_email.is_read {
        update!(received_email { is_read: true }).await?;
    }

    Ok(inertia::render(
        "EmailView",
        props! {
            generatedEmail => generated_email,
            email => received_email,
        },
    ))
}

pub async fn check_new(
    Authenticated(user): Authenticated<User>,
    generated_email: GeneratedEmail,
    imap_config: Section<ImapConfig>,
) -> laravel::Result<Json<Value>> {
    user.authorize(GeneratedEmailPolicy::view, &generated_email)
        .await?;

    ImapService::sync_if_configured_throttled(&imap_config, 6).await;

    let emails = ReceivedEmail::query()
        .filter(ReceivedEmail::generated_email_id.eq(generated_email.id))
        .order_by(ReceivedEmail::received_at.desc())
        .order_by(ReceivedEmail::id.desc())
        .get()
        .await?;

    let count = emails.len();

    Ok(Json(json!({
        "emails": emails,
        "count": count,
    })))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    generated_email: GeneratedEmail,
    received_email: ReceivedEmail,
) -> laravel::Result<Redirect> {
    user.authorize(GeneratedEmailPolicy::delete, &generated_email)
        .await?;

    if received_email.generated_email_id != generated_email.id {
        laravel::abort!(404);
    }

    received_email.delete().await?;
    inertia::flash("success", "Email deleted.")?;

    Ok(Redirect::back())
}
