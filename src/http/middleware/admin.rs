use laravel::auth::Auth;
use laravel::http::{Next, Request, Response, middleware};

use crate::models::User;

#[middleware]
pub async fn require_admin(
    auth: Auth<User>,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    let Some(user) = auth.user().await? else {
        laravel::abort!(403, "Unauthorized. Super Admin access required.");
    };

    if !user.is_admin {
        laravel::abort!(403, "Unauthorized. Super Admin access required.");
    }

    Ok(next.run(request).await)
}
