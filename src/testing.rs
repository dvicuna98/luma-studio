use laravel::Application;
use laravel::foundation::ApplicationBuilder;

/// Create a fresh application for tests, reading `.env.testing` or `.env` with the overrides below.
pub fn create() -> Application {
    configure().create()
}

/// A fresh application for tests of the open studio, the one without accounts.
pub fn create_open() -> Application {
    configure().with_envs([("STUDIO_ACCOUNTS", "false")]).create()
}

pub fn configure() -> ApplicationBuilder {
    crate::configure()
        .for_testing(env!("CARGO_MANIFEST_DIR"))
        .with_envs([
            ("APP_ENV", "testing"),
            ("APP_DEBUG", "true"),
            ("BCRYPT_ROUNDS", "4"),
            ("BROADCAST_CONNECTION", "discard"),
            ("CACHE_STORE", "memory"),
            ("FEATURE_STORE", "memory"),
            ("INERTIA_SSR", "false"),
            ("MAIL_MAILER", "log"),
            ("OTEL_SDK_DISABLED", "true"),
            ("QUEUE_CONNECTION", "sync"),
            ("SEARCH_ENGINE", "database"),
            ("SESSION_DRIVER", "memory"),
            ("SMS_SENDER", "log"),
            ("WORKFLOW_STORE", "memory"),
            ("DATABASE_URL", "sqlite://storage/app/testing.sqlite?mode=rwc"),
            ("FIREBASE_PROJECT_ID", "luma-studio-test"),
            // Most of what is tested lives where the studio has accounts; `create_open` turns them off.
            ("STUDIO_ACCOUNTS", "true"),
            ("STUDIO_ADMIN_EMAILS", "owner@example.com"),
            ("STUDIO_OPEN_SIGNUP", "false"),
            ("STUDIO_DEV_LOGIN", "false"),
        ])
        .refresh_database()
}
