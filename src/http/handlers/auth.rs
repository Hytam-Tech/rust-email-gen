use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Inertia, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::ValidRequest;

use crate::http::handlers::dashboard;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct LoginInput {
    #[transform(lowercase)]
    #[validate(required, email)]
    pub email: String,
    #[validate(required)]
    pub password: Password,
    #[serde(default)]
    pub remember: bool,
}

#[laravel::input(fills = User)]
#[validate(anyone)]
pub struct RegisterInput {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email))]
    pub email: String,
    #[validate(required, password, confirmed)]
    pub password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdatePasswordInput {
    #[validate(required, current_password)]
    pub current_password: Password,
    #[validate(required, password, confirmed)]
    pub password: Password,
}

#[laravel::auth::page(login)]
pub async fn show_login() -> Page {
    inertia::render("Auth/Login", props! {})
}

pub async fn login(auth: Auth<User>, input: ValidRequest<LoginInput>) -> laravel::Result<Redirect> {
    let limit = Limit::per_minute(5);
    let key = format!("login:{}|{}", input.email.to_lowercase(), input.request().ip());

    rate_limit::check(&key, limit).await??;

    if let Err(err) = auth
        .attempt(&input.email, &input.password)
        .remember(input.remember)
        .await
    {
        rate_limit::hit(&key, limit).await?;
        return Err(err);
    }

    rate_limit::clear(&key).await?;

    Ok(Redirect::intended(dashboard::index, ()))
}

pub async fn show_register() -> Page {
    inertia::render("Auth/Register", props! {})
}

pub async fn register(
    auth: Auth<User>,
    Valid(input): Valid<RegisterInput>,
) -> laravel::Result<Redirect> {
    let user = create!(User {
        email_verified_at: laravel::now(),
        ..input
    })
    .await?;

    auth.login(&user).await?;

    Ok(redirect!(dashboard::index))
}

pub async fn logout(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();

    Ok(Redirect::to("/"))
}

pub async fn update_password(
    auth: Auth<User>,
    Valid(input): Valid<UpdatePasswordInput>,
) -> laravel::Result<Redirect> {
    auth.update_password(&input.password).await?;
    inertia::flash("success", "Password updated successfully.")?;

    Ok(Redirect::back())
}
