use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct ImapConfig {
    #[env("IMAP_HOST", default = "localhost")]
    pub host: String,

    #[env("IMAP_PORT", default = 993)]
    pub port: u16,

    #[env("IMAP_ENCRYPTION", default = "ssl")]
    pub encryption: String,

    #[env("IMAP_USERNAME", default = "")]
    pub username: String,

    #[env("IMAP_PASSWORD", default = "")]
    pub password: String,

    #[env("IMAP_DOMAIN", default = "example.com")]
    pub domain: String,

    #[env("EMAIL_EXPIRE_MINUTES", default = 0)]
    pub email_expire_minutes: i64,

    #[env("EMAIL_MAX_PER_USER", default = 0)]
    pub email_max_per_user: i64,

    #[env("IMAP_DELETE_AFTER_FETCH", default = true)]
    pub delete_after_fetch: bool,
}

impl ImapConfig {
    pub fn is_configured(&self) -> bool {
        !self.username.is_empty() && !self.password.is_empty() && self.host != "localhost"
    }
}
