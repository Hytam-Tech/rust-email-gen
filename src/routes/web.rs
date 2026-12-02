use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::http::middleware::PreventRequestForgery;
use laravel::prelude::*;

use crate::http::handlers::{admin, auth, dashboard, email_generator, inbox, profile, welcome};
use crate::http::middleware::require_admin;

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show_login);
        route.post("/login", auth::login);
        route.get("/register", auth::show_register);
        route.post("/register", auth::register);
    });

    route.middleware(Authenticate).group(|route| {
        route.post("/logout", auth::logout);
        route.put("/password", auth::update_password);

        route.get("/dashboard", dashboard::index);

        route.post("/emails/generate", email_generator::store);
        route.delete("/emails/{generated_email}", email_generator::destroy);

        route.get("/inbox/{generated_email}", inbox::index);
        route.get("/inbox/{generated_email}/check", inbox::check_new);
        route.get("/inbox/{generated_email}/{received_email}", inbox::show);
        route.delete("/inbox/{generated_email}/{received_email}", inbox::destroy);

        route.get("/profile", profile::edit);
        route.patch("/profile", profile::update);
        route.delete("/profile", profile::destroy);
    });

    route
        .prefix("/admin")
        .middleware((Authenticate, require_admin))
        .group(|route| {
            route.get("/", admin::index);
            route.post("/users/{user}/toggle-admin", admin::toggle_admin);
            route.delete("/users/{user}", admin::delete_user);
            route.delete("/emails/{generated_email}", admin::delete_generated_email);
            route.delete(
                "/received-emails/{received_email}",
                admin::delete_received_email,
            );
            route.post("/sync-imap", admin::sync_imap);
            route.post("/cleanup-expired", admin::cleanup_expired);
        });

    route
        .fallback(async || laravel::abort(404))
        .without_middleware::<PreventRequestForgery>();
}
