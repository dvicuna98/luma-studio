//! Routes for programs that are no part of a browser's visit: no session, no cookies, no forms.

use laravel::http::middleware::{LimitBody, Throttle};
use laravel::prelude::*;

use crate::http::handlers::machines;

pub fn routes(route: &mut Router) {
    route
        .middleware(Throttle::per_minute(60).bucket("reference"))
        .group(|route| {
            route.get("/llms.txt", machines::guide);
            route.get("/llms-full.txt", machines::format);
        });

    route
        .post("/mcp", machines::tools)
        .middleware(LimitBody::megabytes(8))
        .middleware(Throttle::per_minute(60).bucket("tools"))
        .middleware(Throttle::per_hour(6000).bucket("tools-everyone").global());
    route.get("/mcp", machines::tools_closed);
    route.delete("/mcp", machines::tools_closed);
}
