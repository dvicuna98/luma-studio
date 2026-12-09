mod handle_inertia_requests;

use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::models::User;

pub use handle_inertia_requests::HandleInertiaRequests;

/// Lets only the owners of the studio through.
#[middleware]
pub async fn ensure_admin(request: Request, next: Next) -> laravel::Result<Response> {
    let admin = request.user::<User>().await?.is_some_and(|user| user.is_admin());
    laravel::abort_unless(admin, 403)?;

    Ok(next.run(request).await)
}
