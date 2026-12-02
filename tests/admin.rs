use app::models::{GeneratedEmail, ReceivedEmail, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn non_admin_users_cannot_access_admin_panel(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/admin").acting_as(&user).await.assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn admin_can_view_dashboard_toggle_roles_and_delete_records(
    app: Application,
) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;
    let target_user = User::factory().create().await?;
    let generated = create!(GeneratedEmail::factory() { user: &target_user }).await?;
    let received = create!(ReceivedEmail::factory() {
        generated_email: &generated,
    })
    .await?;

    app.get("/admin")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Dashboard")
        .has("stats")
        .has("users")
        .has("generatedEmails")
        .has("receivedEmails")
        .has("imapConfig");

    app.post(format!("/admin/users/{}/toggle-admin", target_user.id))
        .acting_as(&admin)
        .from("/admin")
        .await
        .assert_redirect_back();
    assert!(User::find_or_fail(target_user.id).await?.is_admin);

    // Admin cannot demote themselves
    app.post(format!("/admin/users/{}/toggle-admin", admin.id))
        .acting_as(&admin)
        .from("/admin")
        .await
        .assert_redirect_back();
    assert!(User::find_or_fail(admin.id).await?.is_admin);

    app.delete(format!("/admin/received-emails/{}", received.id))
        .acting_as(&admin)
        .from("/admin")
        .await
        .assert_redirect_back();
    app.assert_model_missing(&received).await;

    app.delete(format!("/admin/emails/{}", generated.id))
        .acting_as(&admin)
        .from("/admin")
        .await
        .assert_redirect_back();
    app.assert_model_missing(&generated).await;

    app.delete(format!("/admin/users/{}", target_user.id))
        .acting_as(&admin)
        .from("/admin")
        .await
        .assert_redirect_back();
    app.assert_model_missing(&target_user).await;

    // Admin cannot delete themselves
    app.delete(format!("/admin/users/{}", admin.id))
        .acting_as(&admin)
        .from("/admin")
        .await
        .assert_redirect_back();
    app.assert_model_exists(&admin).await;

    Ok(())
}
