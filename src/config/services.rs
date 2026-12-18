use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct Sentry {
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,
}

/// The Firebase project people sign in with.
#[derive(Debug, Clone, Section)]
pub struct Firebase {
    #[env("FIREBASE_PROJECT_ID")]
    pub project_id: Option<String>,
}

/// Who may use the studio, and how.
#[derive(Debug, Clone, Section)]
pub struct Studio {
    /// Turns accounts on: signing in, invitations, sending packs for review, publishing them and the
    /// owners' pages. Off, the studio is open: anyone works in a corner of their own without an
    /// account, and a pack leaves only as a `.luma` file.
    #[env("STUDIO_ACCOUNTS", default = false)]
    pub accounts: bool,

    /// Email addresses of the owners, who invite creators and review their packs.
    #[env("STUDIO_ADMIN_EMAILS", separator = ",")]
    pub admin_emails: Vec<String>,

    /// Treats everyone who signs in as an invited creator.
    #[env("STUDIO_OPEN_SIGNUP", default = false)]
    pub open_signup: bool,

    /// Lets developers sign in with just an email address. Only honoured on a local environment.
    #[env("STUDIO_DEV_LOGIN", default = false)]
    pub dev_login: bool,
}

/// Whether the studio has accounts; without them it is open to anyone.
pub fn accounts() -> bool {
    laravel::config().section::<Studio>().accounts
}

impl Studio {
    pub fn is_admin(&self, email: &str) -> bool {
        self.admin_emails
            .iter()
            .any(|admin| admin.trim().eq_ignore_ascii_case(email))
    }
}
