use std::collections::{HashMap, HashSet};
use std::io::{Read, Write};
use std::net::TcpStream;
use std::sync::LazyLock;
use std::time::Duration;

use laravel::cache;
use laravel::model::create;
use laravel::prelude::*;
use laravel::task;
use laravel::time::Timestamp;
use mail_parser::{AddressList, MessageParser};
use native_tls::TlsStream;
use regex::Regex;

use crate::config::ImapConfig;
use crate::models::{GeneratedEmail, ReceivedEmail};

static HEADER_RECIPIENT_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)(?:Delivered-To|Envelope-To|X-Delivered-To|X-Original-To):\s*<?([^>\r\n]+)>?")
        .expect("valid header regex")
});

enum ImapSession {
    Tls(Box<imap::Session<TlsStream<TcpStream>>>),
    Plain(imap::Session<TcpStream>),
}

#[derive(Debug, Clone)]
pub struct ImapTestResult {
    pub success: bool,
    pub mailbox: Option<String>,
    pub messages: u32,
    pub recent: u32,
    pub error: Option<String>,
}

struct ParsedIncomingEmail {
    message_id: Option<String>,
    recipients: Vec<String>,
    from_address: String,
    from_name: Option<String>,
    subject: Option<String>,
    body_html: Option<String>,
    body_text: Option<String>,
    received_at: Timestamp,
    uid_or_seq: u32,
}

pub struct ImapService;

impl ImapService {
    pub async fn sync_if_configured_throttled(config: &ImapConfig, lock_seconds: u64) {
        if !config.is_configured() {
            return;
        }

        let lock_ttl = (lock_seconds as i64).seconds();
        let Ok(true) = cache::add("imap_sync_lock", true, lock_ttl).await else {
            return;
        };

        if let Err(err) = Self::fetch_new_emails(config).await {
            tracing::warn!(error = %err, "IMAP throttled sync failed");
        }
    }

    pub async fn fetch_new_emails(config: &ImapConfig) -> laravel::Result<Vec<ReceivedEmail>> {
        let active_emails = GeneratedEmail::query()
            .filter(GeneratedEmail::active())
            .get()
            .await?;

        if active_emails.is_empty() {
            return Ok(Vec::new());
        }

        let active_map: HashMap<String, i64> = active_emails
            .into_iter()
            .map(|e| (e.email_address.to_lowercase(), e.id))
            .collect();

        let existing_ids: HashSet<String> = ReceivedEmail::query()
            .filter(ReceivedEmail::message_id.is_not_null())
            .pluck(ReceivedEmail::message_id)
            .await?
            .into_iter()
            .flatten()
            .collect();

        let config_clone = config.clone();
        let parsed_messages = task::spawn_blocking(move || {
            Self::fetch_blocking(&config_clone, &active_map, &existing_ids)
        })
        .await
        .map_err(|err| laravel::Error::msg(format!("IMAP task join error: {err}")))??;

        let mut created = Vec::new();

        for (generated_email_id, msg) in parsed_messages {
            if let Some(ref mid) = msg.message_id
                && ReceivedEmail::query()
                    .filter(ReceivedEmail::message_id.eq(mid))
                    .exists()
                    .await?
            {
                continue;
            }

            let received = create!(ReceivedEmail {
                generated_email_id,
                message_id: msg.message_id,
                from_address: msg.from_address,
                from_name: msg.from_name,
                subject: msg.subject,
                body_html: msg.body_html,
                body_text: msg.body_text,
                received_at: msg.received_at,
                is_read: false,
            })
            .await?;

            created.push(received);
        }

        Ok(created)
    }

    pub async fn test_connection(config: &ImapConfig) -> ImapTestResult {
        let config_clone = config.clone();
        match task::spawn_blocking(move || Self::test_blocking(&config_clone)).await {
            Ok(result) => result,
            Err(err) => ImapTestResult {
                success: false,
                mailbox: None,
                messages: 0,
                recent: 0,
                error: Some(format!("Task error: {err}")),
            },
        }
    }

    fn connect_session(config: &ImapConfig) -> Result<ImapSession, String> {
        let addr = format!("{}:{}", config.host, config.port);
        let tcp = TcpStream::connect(&addr).map_err(|e| format!("TCP connect failed: {e}"))?;
        let _ = tcp.set_read_timeout(Some(Duration::from_secs(15)));
        let _ = tcp.set_write_timeout(Some(Duration::from_secs(10)));

        let enc = config.encryption.to_lowercase();
        if enc == "ssl" {
            let tls = native_tls::TlsConnector::builder()
                .danger_accept_invalid_certs(true)
                .build()
                .map_err(|e| format!("TLS builder error: {e}"))?;
            let tls_stream = tls
                .connect(&config.host, tcp)
                .map_err(|e| format!("TLS handshake failed: {e}"))?;
            let mut client = imap::Client::new(tls_stream);
            client
                .read_greeting()
                .map_err(|e| format!("IMAP greeting failed: {e}"))?;
            let session = client
                .login(&config.username, &config.password)
                .map_err(|(e, _)| format!("IMAP login failed: {e}"))?;
            Ok(ImapSession::Tls(Box::new(session)))
        } else if enc == "tls" {
            let tls = native_tls::TlsConnector::builder()
                .danger_accept_invalid_certs(true)
                .build()
                .map_err(|e| format!("TLS builder error: {e}"))?;
            let mut plain_client = imap::Client::new(tcp);
            plain_client
                .read_greeting()
                .map_err(|e| format!("IMAP greeting failed: {e}"))?;
            let tls_client = plain_client
                .secure(&config.host, &tls)
                .map_err(|e| format!("STARTTLS failed: {e}"))?;
            let session = tls_client
                .login(&config.username, &config.password)
                .map_err(|(e, _)| format!("IMAP login failed: {e}"))?;
            Ok(ImapSession::Tls(Box::new(session)))
        } else {
            let mut client = imap::Client::new(tcp);
            client
                .read_greeting()
                .map_err(|e| format!("IMAP greeting failed: {e}"))?;
            let session = client
                .login(&config.username, &config.password)
                .map_err(|(e, _)| format!("IMAP login failed: {e}"))?;
            Ok(ImapSession::Plain(session))
        }
    }

    fn test_blocking(config: &ImapConfig) -> ImapTestResult {
        match Self::connect_session(config) {
            Ok(ImapSession::Tls(mut session)) => Self::test_with_session(&mut session),
            Ok(ImapSession::Plain(mut session)) => Self::test_with_session(&mut session),
            Err(err) => ImapTestResult {
                success: false,
                mailbox: None,
                messages: 0,
                recent: 0,
                error: Some(err),
            },
        }
    }

    fn test_with_session<T: Read + Write>(session: &mut imap::Session<T>) -> ImapTestResult {
        let result = match session.select("INBOX") {
            Ok(mailbox) => ImapTestResult {
                success: true,
                mailbox: Some("INBOX".to_string()),
                messages: mailbox.exists,
                recent: mailbox.recent,
                error: None,
            },
            Err(err) => ImapTestResult {
                success: false,
                mailbox: None,
                messages: 0,
                recent: 0,
                error: Some(format!("Select INBOX failed: {err}")),
            },
        };

        let _ = session.logout();
        result
    }

    fn fetch_blocking(
        config: &ImapConfig,
        active_map: &HashMap<String, i64>,
        existing_ids: &HashSet<String>,
    ) -> laravel::Result<Vec<(i64, ParsedIncomingEmail)>> {
        match Self::connect_session(config).map_err(laravel::Error::msg)? {
            ImapSession::Tls(mut session) => {
                Self::fetch_with_session(&mut session, config, active_map, existing_ids)
            }
            ImapSession::Plain(mut session) => {
                Self::fetch_with_session(&mut session, config, active_map, existing_ids)
            }
        }
    }

    fn fetch_with_session<T: Read + Write>(
        session: &mut imap::Session<T>,
        config: &ImapConfig,
        active_map: &HashMap<String, i64>,
        existing_ids: &HashSet<String>,
    ) -> laravel::Result<Vec<(i64, ParsedIncomingEmail)>> {
        session
            .select("INBOX")
            .map_err(|e| laravel::Error::msg(format!("Select INBOX failed: {e}")))?;

        let unseen = session.search("UNSEEN").unwrap_or_default();
        let all = session.search("ALL").unwrap_or_default();

        let mut seqs: Vec<u32> = unseen.into_iter().chain(all).collect();
        seqs.sort_unstable();
        seqs.dedup();

        if seqs.is_empty() {
            let _ = session.logout();
            return Ok(Vec::new());
        }

        if seqs.len() > 50 {
            seqs = seqs.split_off(seqs.len() - 50);
        }

        let seq_set = seqs
            .iter()
            .map(ToString::to_string)
            .collect::<Vec<_>>()
            .join(",");

        let fetches = session
            .fetch(&seq_set, "RFC822")
            .map_err(|e| laravel::Error::msg(format!("IMAP fetch failed: {e}")))?;

        let parser = MessageParser::default();
        let mut matched_records = Vec::new();
        let mut matched_seqs = Vec::new();

        for fetch in fetches.iter() {
            let Some(raw_body) = fetch.body() else {
                continue;
            };

            let Some(parsed) = Self::parse_raw_email(&parser, raw_body, fetch.message) else {
                continue;
            };

            if let Some(ref mid) = parsed.message_id
                && existing_ids.contains(mid)
            {
                continue;
            }

            if let Some(generated_email_id) = parsed
                .recipients
                .iter()
                .find_map(|addr| active_map.get(addr).copied())
            {
                matched_seqs.push(parsed.uid_or_seq);
                matched_records.push((generated_email_id, parsed));
            }
        }

        if !matched_seqs.is_empty() {
            let flag_set = matched_seqs
                .iter()
                .map(ToString::to_string)
                .collect::<Vec<_>>()
                .join(",");

            if config.delete_after_fetch {
                let _ = session.store(&flag_set, "+FLAGS (\\Deleted)");
                let _ = session.expunge();
            } else {
                let _ = session.store(&flag_set, "+FLAGS (\\Seen)");
            }
        }

        let _ = session.logout();
        Ok(matched_records)
    }

    fn parse_raw_email(
        parser: &MessageParser,
        raw_body: &[u8],
        seq: u32,
    ) -> Option<ParsedIncomingEmail> {
        let message = parser.parse(raw_body)?;

        let message_id = message.message_id().map(|id| format!("<{id}>"));

        let mut recipients = Vec::new();
        Self::collect_addresses(message.to(), &mut recipients);
        Self::collect_addresses(message.cc(), &mut recipients);

        let raw_text = String::from_utf8_lossy(raw_body);
        let header_section = raw_text
            .split("\r\n\r\n")
            .next()
            .or_else(|| raw_text.split("\n\n").next())
            .unwrap_or("");

        for cap in HEADER_RECIPIENT_RE.captures_iter(header_section) {
            if let Some(m) = cap.get(1) {
                let addr = m.as_str().trim().to_lowercase();
                if !addr.is_empty() && !recipients.contains(&addr) {
                    recipients.push(addr);
                }
            }
        }

        let (from_address, from_name) = match message.from().and_then(|a| a.first()) {
            Some(addr) => (
                addr.address().unwrap_or("unknown@unknown").to_string(),
                addr.name().map(ToString::to_string),
            ),
            None => ("unknown@unknown".to_string(), None),
        };

        let subject = message.subject().map(ToString::to_string);
        let body_html = message.body_html(0).map(|s| s.into_owned());
        let body_text = message.body_text(0).map(|s| s.into_owned());

        let received_at = message
            .date()
            .and_then(|dt| Timestamp::from_second(dt.to_timestamp()).ok())
            .unwrap_or_else(|| laravel::now().timestamp());

        Some(ParsedIncomingEmail {
            message_id,
            recipients,
            from_address,
            from_name,
            subject,
            body_html,
            body_text,
            received_at,
            uid_or_seq: seq,
        })
    }

    fn collect_addresses(addr: Option<AddressList<'_>>, out: &mut Vec<String>) {
        let Some(addr) = addr else {
            return;
        };
        for mailbox in addr.mailboxes() {
            if let Some(email) = mailbox.address() {
                let normalized = email.trim().to_lowercase();
                if !normalized.is_empty() && !out.contains(&normalized) {
                    out.push(normalized);
                }
            }
        }
    }
}
