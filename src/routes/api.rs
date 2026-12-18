use laravel::http::middleware::{LimitBody, Throttle};
use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::machines;

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));

    // What a program needs to make a pack: open to anyone, and only ever read.
    route
        .middleware(Throttle::per_minute(60).bucket("reference"))
        .group(|route| {
            route.get("/catalog", machines::catalog);
            route.get("/catalog/{slot}", machines::sprite);
            route.get("/format", machines::rules);
        });
    route
        .post("/check", machines::inspect)
        .middleware(LimitBody::megabytes(32))
        .middleware(Throttle::per_minute(20).bucket("checks"))
        .middleware(Throttle::per_hour(2000).bucket("checks-everyone").global());
}
