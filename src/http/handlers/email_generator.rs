use laravel::auth::Authenticated;
use laravel::config::Section;
use laravel::inertia;
use laravel::prelude::*;

use crate::config::ImapConfig;
use crate::models::{GeneratedEmail, GeneratedEmailPolicy, User};
use crate::services::{EmailGeneratorService, GenerateEmailError};

pub async fn store(
    Authenticated(user): Authenticated<User>,
    imap_config: Section<ImapConfig>,
) -> laravel::Result<Redirect> {
    match EmailGeneratorService::generate(&user, &imap_config).await {
        Ok(email) => {
            inertia::flash(
                "success",
                format!("Email address generated: {}", email.email_address),
            )?;
        }
        Err(GenerateEmailError::LimitReached(max)) => {
            inertia::flash(
                "error",
                format!(
                    "Maximum of {max} active emails reached. Please delete or wait for existing ones to expire."
                ),
            )?;
        }
        Err(GenerateEmailError::Framework(err)) => return Err(err),
    }

    Ok(Redirect::back())
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    generated_email: GeneratedEmail,
) -> laravel::Result<Redirect> {
    user.authorize(GeneratedEmailPolicy::delete, &generated_email)
        .await?;

    EmailGeneratorService::deactivate(generated_email).await?;
    inertia::flash("success", "Email address deactivated.")?;

    Ok(Redirect::back())
}
