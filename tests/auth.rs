use app::models::User;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_are_redirected_from_dashboard(app: Application) {
    app.get("/dashboard").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn users_can_register_and_are_redirected_to_dashboard(app: Application) -> laravel::Result<()> {
    app.post("/register")
        .from("/register")
        .form([
            ("name", "Operator"),
            ("email", "operator@example.com"),
            ("password", "Password123!"),
            ("password_confirmation", "Password123!"),
        ])
        .await
        .assert_redirect_to("/dashboard")
        .assert_authenticated();

    app.assert_database_has(
        "users",
        json!({
            "email": "operator@example.com",
            "name": "Operator",
            "is_admin": false,
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn users_can_login_and_logout(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() {
        email: "login@example.com",
        password: "secret-password",
    })
    .await?;

    let response = app
        .post("/login")
        .from("/login")
        .form([
            ("email", user.email.as_str()),
            ("password", "secret-password"),
        ])
        .await;

    response
        .assert_redirect_to("/dashboard")
        .assert_authenticated_as(&user);

    app.post("/logout")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/")
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn users_cannot_login_with_invalid_password(app: Application) -> laravel::Result<()> {
    let user = create!(User::factory() {
        email: "badpass@example.com",
        password: "correct-password",
    })
    .await?;

    app.post("/login")
        .from("/login")
        .form([("email", user.email.as_str()), ("password", "wrong")])
        .await
        .assert_redirect_back_with_errors(&["email"])
        .assert_guest();

    Ok(())
}
