use std::sync::atomic::{AtomicUsize, Ordering};

use laravel::config::database::{ConnectionConfig, Database};
use laravel::config::{self, Env};
use laravel::db::sqlx::sqlite::SqliteConnectOptions;

static TEST_SQLITE_SEQ: AtomicUsize = AtomicUsize::new(0);

#[config::section]
fn database(env: &Env) -> Database {
    let mut database = Database::from_env(env);

    database
        .add_connection(
            "postgres",
            ConnectionConfig::new("postgres://postgres@127.0.0.1/laravel"),
        )
        .apply_env(env);

    if env.get::<String>("APP_ENV").as_deref() == Some("testing")
        && env.get::<String>("DB_CONNECTION").as_deref() == Some("sqlite")
    {
        let seq = TEST_SQLITE_SEQ.fetch_add(1, Ordering::Relaxed);
        let opts = SqliteConnectOptions::new()
            .filename(format!("//mem/test_{seq}"))
            .in_memory(true)
            .shared_cache(true);
        database.add_connection("sqlite", ConnectionConfig::sqlite(opts));
    }

    database
}
