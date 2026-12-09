use async_trait::async_trait;

/// A person whose sign-in an identity provider vouched for.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Identity {
    /// The provider's own id for the person, when it has one.
    pub uid: Option<String>,
    pub email: String,
    pub name: Option<String>,
}

/// Confirms that a sign-in token handed over by the browser is genuine.
#[async_trait]
pub trait IdentityProvider: Send + Sync {
    /// The identity behind the token, or `None` when the token cannot be trusted.
    async fn verify(&self, id_token: &str) -> laravel::Result<Option<Identity>>;
}
