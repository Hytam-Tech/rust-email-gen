use laravel::auth::Auth;
use laravel::inertia::{self, Page, props};

use crate::models::User;

pub async fn show(auth: Auth<User>) -> laravel::Result<Page> {
    let is_authenticated = auth.check().await?;

    Ok(inertia::render(
        "Welcome",
        props! {
            canLogin => true,
            canRegister => true,
            isAuthenticated => is_authenticated,
            laravelVersion => laravel::VERSION,
            rustVersion => env!("CARGO_PKG_VERSION"),
        },
    ))
}
