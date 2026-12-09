use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::http::handlers::admin::{invites, messages as inbox, overview, reviews};
use crate::http::handlers::{
    catalog, dev_sessions, home, messages, pack_exports, pack_submissions, packs, sessions, sprites,
};
use crate::http::middleware::ensure_admin;

pub fn routes(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route
            .post("/login", sessions::store)
            .middleware(Throttle::per_minute(10));
        route
            .post("/dev-login", dev_sessions::store)
            .middleware(Throttle::per_minute(10));
    });

    route.get("/", home::show);
    route.get("/about", home::about);
    route.get("/privacy", home::privacy);
    // Anyone may write, so the door is narrow: a few a minute from one address, and a ceiling for everyone
    // together. The handler counts accepted messages on top of this.
    route
        .post("/messages", messages::store)
        .middleware(Throttle::per_minute(8).bucket("messages"))
        .middleware(Throttle::per_hour(400).bucket("messages-everyone").global());

    route.middleware(Authenticate).group(|route| {
        route.get("/catalog", catalog::index);
        route.inertia("/guide", "Guide");
        route.post("/logout", sessions::destroy);

        route.get("/packs", packs::index);
        route.post("/packs", packs::store);
        route.get("/packs/{pack}", packs::show);
        route.put("/packs/{pack}", packs::update);
        route.delete("/packs/{pack}", packs::destroy);

        route.post("/packs/{pack}/sprites", sprites::store);
        route.get("/packs/{pack}/sprites/{sprite}", sprites::edit);
        route.put("/packs/{pack}/sprites/{sprite}", sprites::update);
        route.delete("/packs/{pack}/sprites/{sprite}", sprites::destroy);

        route.post("/packs/{pack}/submission", pack_submissions::store);
        route.delete("/packs/{pack}/submission", pack_submissions::destroy);
        route.get("/packs/{pack}/export", pack_exports::show);

        route.prefix("/admin").middleware(ensure_admin).group(|route| {
            route.get("/", overview::show);
            route.get("/invites", invites::index);
            route.post("/invites", invites::store);
            route.delete("/invites/{invite}", invites::destroy);

            route.get("/messages", inbox::index);
            route.put("/messages/{message}", inbox::update);
            route.delete("/messages/{message}", inbox::destroy);

            route.get("/reviews", reviews::index);
            route.get("/reviews/{pack}", reviews::show);
            route.put("/reviews/{pack}", reviews::update);
        });
    });

    route.fallback(async || laravel::abort(404));
}
