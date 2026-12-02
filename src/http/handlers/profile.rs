use laravel::auth::{Auth, Authenticated};
use laravel::hash::Password;
use laravel::inertia::{self, Inertia, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;

use crate::models::User;

#[laravel::input(fills = User)]
#[validate(authenticated)]
pub struct ProfileUpdateInput {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email, ignore = user))]
    pub email: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct DestroyProfileInput {
    #[validate(required, current_password)]
    pub password: Password,
}

pub async fn edit(request: Request) -> Page {
    let status = request
        .session()
        .ok()
        .and_then(|s| s.get::<String>("status"));

    inertia::render(
        "Profile/Edit",
        props! {
            mustVerifyEmail => false,
            status => status,
        },
    )
}

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    Valid(input): Valid<ProfileUpdateInput>,
) -> laravel::Result<Redirect> {
    if input.email != user.email {
        update!(user {
            email_verified_at: None::<Timestamp>,
            ..input
        })
        .await?;
    } else {
        update!(user { ..input }).await?;
    }

    inertia::flash("success", "Profile updated.")?;

    Ok(Redirect::back())
}

pub async fn destroy(
    auth: Auth<User>,
    Authenticated(user): Authenticated<User>,
    inertia: Inertia,
    Valid(_input): Valid<DestroyProfileInput>,
) -> laravel::Result<Redirect> {
    auth.logout().await?;
    user.delete().await?;
    inertia.clear_history();

    Ok(Redirect::to("/"))
}
