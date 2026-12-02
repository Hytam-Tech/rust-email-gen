use app::models::{GeneratedEmail, ReceivedEmail, User};
use app::services::EmailGeneratorService;
use laravel::model::create;
use laravel::testing::prelude::*;

fn limited_emails_app() -> Application {
    app::testing::configure()
        .with_env("EMAIL_MAX_PER_USER", "1")
        .with_env("EMAIL_EXPIRE_MINUTES", "30")
        .with_env("IMAP_DOMAIN", "temp.example.test")
        .create()
}

#[laravel::test]
async fn users_can_generate_and_deactivate_email(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/emails/generate")
        .acting_as(&user)
        .from("/dashboard")
        .await
        .assert_redirect_back();

    let generated = GeneratedEmail::first_where(GeneratedEmail::user_id.eq(user.id))
        .await?
        .expect("generated email created");
    assert!(generated.is_active);
    assert!(generated.email_address.ends_with("@example.com"));

    app.get("/dashboard")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Dashboard")
        .has("generatedEmails");

    app.delete(format!("/emails/{}", generated.id))
        .acting_as(&user)
        .from("/dashboard")
        .await
        .assert_redirect_back();

    let updated = GeneratedEmail::find_or_fail(generated.id).await?;
    assert!(!updated.is_active);

    Ok(())
}

#[laravel::test(app = limited_emails_app)]
async fn max_active_email_limit_is_enforced(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/emails/generate")
        .acting_as(&user)
        .from("/dashboard")
        .await
        .assert_redirect_back();

    app.post("/emails/generate")
        .acting_as(&user)
        .from("/dashboard")
        .await
        .assert_redirect_back();

    let count = GeneratedEmail::query()
        .filter(GeneratedEmail::user_id.eq(user.id) & GeneratedEmail::active())
        .count()
        .await?;
    assert_eq!(count, 1);

    let generated = GeneratedEmail::first_where(GeneratedEmail::user_id.eq(user.id))
        .await?
        .expect("generated email exists");
    assert!(generated.email_address.ends_with("@temp.example.test"));
    assert!(generated.expires_at.is_some());

    Ok(())
}

#[laravel::test]
async fn users_cannot_access_or_deactivate_another_users_email(
    app: Application,
) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let intruder = User::factory().create().await?;
    let generated = create!(GeneratedEmail::factory() { user: &owner }).await?;

    app.get(format!("/inbox/{}", generated.id))
        .acting_as(&intruder)
        .await
        .assert_forbidden();

    app.delete(format!("/emails/{}", generated.id))
        .acting_as(&intruder)
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn viewing_received_email_marks_it_as_read_and_check_returns_json(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let generated = create!(GeneratedEmail::factory() { user: &user }).await?;
    let received = create!(ReceivedEmail::factory() {
        generated_email: &generated,
        subject: "918273 adalah kode verifikasi",
        is_read: false,
    })
    .await?;

    app.get(format!("/inbox/{}/check", generated.id))
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json_path("count", 1);

    app.get(format!("/inbox/{}/{}", generated.id, received.id))
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("EmailView")
        .equals("email.id", received.id);

    let updated = ReceivedEmail::find_or_fail(received.id).await?;
    assert!(updated.is_read);

    app.delete(format!("/inbox/{}/{}", generated.id, received.id))
        .acting_as(&user)
        .from(&format!("/inbox/{}", generated.id))
        .await
        .assert_redirect_back();

    app.assert_model_missing(&received).await;

    Ok(())
}

#[laravel::test]
async fn cleanup_expired_deactivates_only_expired_emails(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let past_email = create!(GeneratedEmail::factory() {
        user: &user,
        expires_at: Some(laravel::now().minus(10.minutes()).timestamp()),
        is_active: true,
    })
    .await?;
    let future_email = create!(GeneratedEmail::factory() {
        user: &user,
        expires_at: Some(laravel::now().plus(60.minutes()).timestamp()),
        is_active: true,
    })
    .await?;
    let permanent_email = create!(GeneratedEmail::factory() {
        user: &user,
        expires_at: None::<laravel::time::Timestamp>,
        is_active: true,
    })
    .await?;

    let deactivated = EmailGeneratorService::cleanup_expired().await?;
    assert_eq!(deactivated, 1);

    assert!(!GeneratedEmail::find_or_fail(past_email.id).await?.is_active);
    assert!(GeneratedEmail::find_or_fail(future_email.id).await?.is_active);
    assert!(GeneratedEmail::find_or_fail(permanent_email.id).await?.is_active);

    let _ = app;
    Ok(())
}
