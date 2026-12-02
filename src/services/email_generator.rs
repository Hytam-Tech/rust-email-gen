use laravel::model::{create, update};
use laravel::prelude::*;
use rand::Rng;

use crate::config::ImapConfig;
use crate::models::{GeneratedEmail, User};

const ADJECTIVES: &[&str] = &[
    "cool", "fast", "blue", "red", "green", "wild", "calm", "bold", "dark", "gold", "iron",
    "jade", "keen", "nova", "pure", "sage", "true", "warm", "zen", "epic",
];

const NOUNS: &[&str] = &[
    "tiger", "eagle", "wolf", "hawk", "bear", "lion", "fox", "deer", "owl", "cat", "star", "moon",
    "sun", "wave", "wind", "fire", "ice", "rock", "leaf", "bolt",
];

#[derive(Debug, thiserror::Error)]
pub enum GenerateEmailError {
    #[error("Maximum of {0} active emails reached. Please delete or wait for existing ones to expire.")]
    LimitReached(i64),
    #[error("{0}")]
    Framework(laravel::Error),
}

impl From<laravel::Error> for GenerateEmailError {
    fn from(err: laravel::Error) -> Self {
        Self::Framework(err)
    }
}

pub struct EmailGeneratorService;

impl EmailGeneratorService {
    pub async fn generate(
        user: &User,
        config: &ImapConfig,
    ) -> Result<GeneratedEmail, GenerateEmailError> {
        if config.email_max_per_user > 0 {
            let active_count = GeneratedEmail::query()
                .filter(GeneratedEmail::user_id.eq(user.id) & GeneratedEmail::active())
                .count()
                .await?;

            if active_count as i64 >= config.email_max_per_user {
                return Err(GenerateEmailError::LimitReached(config.email_max_per_user));
            }
        }

        let mut local_part = Self::generate_local_part();
        let mut email_address = format!("{local_part}@{}", config.domain);

        while GeneratedEmail::query()
            .filter(GeneratedEmail::email_address.eq(&email_address))
            .exists()
            .await?
        {
            local_part = Self::generate_local_part();
            email_address = format!("{local_part}@{}", config.domain);
        }

        let expires_at = if config.email_expire_minutes > 0 {
            Some(
                laravel::now()
                    .plus(config.email_expire_minutes.minutes())
                    .timestamp(),
            )
        } else {
            None
        };

        let generated = create!(GeneratedEmail {
            user,
            email_address,
            local_part,
            is_active: true,
            expires_at,
        })
        .await?;

        Ok(generated)
    }

    fn generate_local_part() -> String {
        let mut rng = rand::rng();
        let adj = ADJECTIVES[rng.random_range(0..ADJECTIVES.len())];
        let noun = NOUNS[rng.random_range(0..NOUNS.len())];
        let number = rng.random_range(100..=9999);

        format!("{adj}.{noun}{number}")
    }

    pub async fn deactivate(mut email: GeneratedEmail) -> laravel::Result<GeneratedEmail> {
        update!(email { is_active: false }).await?;
        Ok(email)
    }

    pub async fn cleanup_expired() -> laravel::Result<u64> {
        let now = laravel::now().timestamp();
        let affected = update!(
            GeneratedEmail::query().filter(
                GeneratedEmail::is_active.eq(true)
                    & GeneratedEmail::expires_at.is_not_null()
                    & GeneratedEmail::expires_at.le(now)
            ) {
                is_active: false,
            }
        )
        .await?;

        Ok(affected)
    }
}
