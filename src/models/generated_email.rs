use laravel::auth::policy;
use laravel::db::Condition;
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{ReceivedEmail, User};

#[model]
pub struct GeneratedEmail {
    pub id: i64,
    pub user_id: i64,
    pub email_address: String,
    pub local_part: String,
    #[default]
    pub is_active: bool,
    pub expires_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
    #[has_many]
    pub received_emails: HasMany<ReceivedEmail>,
}

impl GeneratedEmail {
    pub fn active() -> Condition {
        GeneratedEmail::is_active.eq(true)
            & (GeneratedEmail::expires_at.is_null() | GeneratedEmail::expires_at.is_future())
    }

    pub fn is_expired(&self) -> bool {
        self.expires_at
            .is_some_and(|expires_at| expires_at <= laravel::now().timestamp())
    }
}

pub struct GeneratedEmailPolicy;

#[policy]
impl GeneratedEmailPolicy {
    pub fn view(user: &User, email: &GeneratedEmail) -> bool {
        user.id == email.user_id
    }

    pub fn delete(user: &User, email: &GeneratedEmail) -> bool {
        user.id == email.user_id
    }
}

#[factory(GeneratedEmail)]
pub struct GeneratedEmailFactory;

impl GeneratedEmailFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<GeneratedEmail> {
        use rand::Rng;

        let num = rand::rng().random_range(100..=9999);
        let local_part = format!("{}.{}{}", fake.word(), fake.word(), num);
        let email_address = format!("{local_part}@example.com");

        create!(GeneratedEmail {
            user: User::factory(),
            email_address,
            local_part,
            is_active: true,
        })
    }
}
