use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{GeneratedEmail, User};

#[model]
pub struct ReceivedEmail {
    pub id: i64,
    pub generated_email_id: i64,
    pub message_id: Option<String>,
    pub from_address: String,
    pub from_name: Option<String>,
    pub subject: Option<String>,
    pub body_html: Option<String>,
    pub body_text: Option<String>,
    pub received_at: Timestamp,
    #[default]
    pub is_read: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub generated_email: BelongsTo<GeneratedEmail>,
}

pub struct ReceivedEmailPolicy;

#[policy]
impl ReceivedEmailPolicy {
    pub fn view(user: &User, _email: &ReceivedEmail, parent: &GeneratedEmail) -> bool {
        user.id == parent.user_id
    }
}

#[factory(ReceivedEmail)]
pub struct ReceivedEmailFactory;

impl ReceivedEmailFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<ReceivedEmail> {
        create!(ReceivedEmail {
            generated_email: GeneratedEmail::factory(),
            message_id: Some(format!("msg_{}@example.test", fake.uuid())),
            from_address: fake.email(),
            from_name: Some(fake.name()),
            subject: Some(fake.sentence()),
            body_html: Some("<p>Test message</p>".to_string()),
            body_text: Some("Test message".to_string()),
            received_at: laravel::now(),
            is_read: false,
        })
    }
}
