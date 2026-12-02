use laravel::console::{Console, command};
use laravel::model::create;
use rand::Rng;

use crate::models::{GeneratedEmail, ReceivedEmail};

/// Simulate an incoming verification email from social media (Facebook, Instagram, Google).
#[command("emails:simulate")]
pub async fn simulate_incoming_email(
    /// The generated email address to send to (defaults to latest active).
    email: Option<String>,
    console: &mut Console,
) -> laravel::Result<u8> {
    let generated_email = if let Some(ref addr) = email {
        GeneratedEmail::first_where(GeneratedEmail::email_address.eq(addr)).await?
    } else {
        GeneratedEmail::query()
            .filter(GeneratedEmail::active())
            .order_by(GeneratedEmail::created_at.desc())
            .order_by(GeneratedEmail::id.desc())
            .first()
            .await?
    };

    let Some(generated_email) = generated_email else {
        console.error("No active generated email found. Please generate an email in the dashboard first.");
        return Ok(1);
    };

    let (code, template_idx, suffix) = {
        let mut rng = rand::rng();
        (
            rng.random_range(100_000..=999_999),
            rng.random_range(0..3),
            rng.random_range(100_000_000u64..=999_999_999u64),
        )
    };

    let (from_name, from_address, subject, body_html, body_text) = match template_idx {
        0 => (
            "Facebook Security",
            "security@facebookmail.com",
            format!("{code} adalah kode konfirmasi akun Facebook Anda"),
            format!(
                r#"<div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e1e4e8; border-radius: 8px;">
                    <h2 style="color: #1877f2;">Facebook</h2>
                    <p style="font-size: 16px; color: #333;">Halo,</p>
                    <p style="font-size: 15px; color: #555;">Kami menerima permintaan untuk memverifikasi akun Anda. Masukkan kode konfirmasi berikut:</p>
                    <div style="background: #f0f2f5; padding: 15px; border-radius: 6px; text-align: center; margin: 20px 0;">
                        <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #1877f2;">{code}</span>
                    </div>
                    <p style="font-size: 13px; color: #888;">Kode ini berlaku selama 15 menit. Jika Anda tidak meminta kode ini, abaikan email ini.</p>
                </div>"#
            ),
            format!(
                "Facebook\n\nHalo,\n\nKode konfirmasi akun Facebook Anda adalah: {code}\n\nKode ini berlaku selama 15 menit."
            ),
        ),
        1 => (
            "Instagram",
            "no-reply@mail.instagram.com",
            format!("{code} adalah kode keamanan Instagram Anda"),
            format!(
                r#"<div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e1e4e8; border-radius: 8px;">
                    <h2 style="color: #cc2366;">Instagram</h2>
                    <p style="font-size: 16px; color: #333;">Hai,</p>
                    <p style="font-size: 15px; color: #555;">Seseorang mencoba mengakses akun Anda. Masukkan kode berikut untuk melanjutkan:</p>
                    <div style="background: #fafafa; border: 1px dashed #cc2366; padding: 15px; border-radius: 6px; text-align: center; margin: 20px 0;">
                        <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #262626;">{code}</span>
                    </div>
                    <p style="font-size: 13px; color: #888;">Keamanan akun Anda adalah prioritas kami.</p>
                </div>"#
            ),
            format!(
                "Instagram\n\nHai,\n\nKode keamanan Instagram Anda: {code}\n\nMasukkan kode ini untuk memverifikasi akun Anda."
            ),
        ),
        _ => (
            "Google Verification",
            "noreply@google.com",
            format!("Kode Verifikasi Google Anda: G-{code}"),
            format!(
                r#"<div style="font-family: Roboto, Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #dadce0; border-radius: 8px;">
                    <h2 style="color: #4285f4;">Google</h2>
                    <p style="font-size: 16px; color: #202124;">Verifikasi Akun</p>
                    <p style="font-size: 14px; color: #5f6368;">Gunakan kode verifikasi berikut untuk menyelesaikan pendaftaran:</p>
                    <div style="margin: 25px 0;">
                        <span style="font-size: 28px; font-weight: 500; letter-spacing: 3px; color: #202124; background: #e8f0fe; padding: 10px 20px; border-radius: 4px;">G-{code}</span>
                    </div>
                    <p style="font-size: 12px; color: #70757a;">Jangan pernah membagikan kode ini kepada siapa pun.</p>
                </div>"#
            ),
            format!(
                "Google\n\nKode Verifikasi Google Anda: G-{code}\n\nJangan pernah membagikan kode ini kepada siapa pun."
            ),
        ),
    };

    create!(ReceivedEmail {
        generated_email: &generated_email,
        message_id: Some(format!("sim_{suffix}@simulated")),
        from_address,
        from_name: Some(from_name.to_string()),
        subject: Some(subject.clone()),
        body_html: Some(body_html),
        body_text: Some(body_text),
        received_at: laravel::now(),
        is_read: false,
    })
    .await?;

    console.info(format!("Simulated email sent to: {}", generated_email.email_address));
    console.info(format!("From: {from_name} <{from_address}>"));
    console.info(format!("Subject: {subject}"));
    console.info(format!("Verification Code: {code}"));

    Ok(0)
}
