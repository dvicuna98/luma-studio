use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::http::handlers::admin::{invites, messages as inbox, overview, reviews};
use crate::http::handlers::{
    catalog, dev_sessions, home, messages, pack_colours, pack_exports, pack_files, pack_items, pack_landscape_art,
    pack_landscape_hours, pack_landscapes, pack_looks, pack_pictures, pack_playground, pack_publications, pack_scenes,
    pack_submissions, pack_themes, pack_thoughts, packs, sessions, sprites, terms, visits,
};
use crate::http::middleware::{accounts, ensure_admin};

pub fn routes(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route
            .post("/login", sessions::store)
            .middleware(accounts)
            .middleware(Throttle::per_minute(10));
        route
            .post("/dev-login", dev_sessions::store)
            .middleware(accounts)
            .middleware(Throttle::per_minute(10));
    });

    // The way into an open studio, the one without accounts. Each visit keeps a row, so it is throttled.
    route
        .post("/visit", visits::store)
        .middleware(Throttle::per_minute(6).bucket("visits"));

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
        route.post("/logout", sessions::destroy).middleware(accounts);

        route.get("/packs", packs::index);
        route.post("/packs", packs::store);
        route.get("/packs/{pack}", packs::show);
        route.put("/packs/{pack}", packs::update);
        route.delete("/packs/{pack}", packs::destroy);

        route.post("/packs/{pack}/sprites", sprites::store);
        route.get("/packs/{pack}/sprites/{sprite}", sprites::edit);
        route.put("/packs/{pack}/sprites/{sprite}", sprites::update);
        route.delete("/packs/{pack}/sprites/{sprite}", sprites::destroy);

        route.get("/packs/{pack}/luma", pack_files::show);
        route.get("/packs/{pack}/playground", pack_playground::show);

        route.put("/packs/{pack}/colours", pack_colours::update);
        route.put("/packs/{pack}/theme", pack_themes::update);
        route.post("/packs/{pack}/looks", pack_looks::store);
        route.put("/packs/{pack}/looks/{pack_look}", pack_looks::update);
        route.delete("/packs/{pack}/looks/{pack_look}", pack_looks::destroy);
        route.post("/packs/{pack}/items", pack_items::store);
        route.put("/packs/{pack}/items/{pack_item}", pack_items::update);
        route.delete("/packs/{pack}/items/{pack_item}", pack_items::destroy);
        route.post("/packs/{pack}/scenes", pack_scenes::store);
        route.put("/packs/{pack}/scenes/{pack_scene}", pack_scenes::update);
        route.delete("/packs/{pack}/scenes/{pack_scene}", pack_scenes::destroy);
        route.post("/packs/{pack}/landscapes", pack_landscapes::store);
        route.get("/packs/{pack}/landscapes/{pack_landscape}", pack_landscapes::edit);
        route.put("/packs/{pack}/landscapes/{pack_landscape}", pack_landscapes::update);
        route.delete("/packs/{pack}/landscapes/{pack_landscape}", pack_landscapes::destroy);
        route.post(
            "/packs/{pack}/landscapes/{pack_landscape}/art",
            pack_landscape_art::store,
        );
        route.get(
            "/packs/{pack}/landscapes/{pack_landscape}/picture",
            pack_landscape_art::picture,
        );
        route.get("/packs/{pack}/landscapes/{pack_landscape}/map", pack_landscape_art::map);
        route.post(
            "/packs/{pack}/landscapes/{pack_landscape}/other",
            pack_landscape_hours::store,
        );
        route.put(
            "/packs/{pack}/landscapes/{pack_landscape}/other",
            pack_landscape_hours::update,
        );
        route.delete(
            "/packs/{pack}/landscapes/{pack_landscape}/other",
            pack_landscape_hours::destroy,
        );
        route.get(
            "/packs/{pack}/landscapes/{pack_landscape}/other/picture",
            pack_landscape_hours::picture,
        );
        route.get(
            "/packs/{pack}/landscapes/{pack_landscape}/other/map",
            pack_landscape_hours::map,
        );
        route.post("/packs/{pack}/thoughts", pack_thoughts::store);
        route.put("/packs/{pack}/thoughts/{pack_thought}", pack_thoughts::update);
        route.delete("/packs/{pack}/thoughts/{pack_thought}", pack_thoughts::destroy);
        route.post("/packs/{pack}/pictures", pack_pictures::store);
        route.get("/packs/{pack}/pictures/{pack_picture}", pack_pictures::show);
        route.delete("/packs/{pack}/pictures/{pack_picture}", pack_pictures::destroy);

        // What only a studio with accounts has: packs go to the owner, who reviews and publishes them.
        route.middleware(accounts).group(|route| {
            route.post("/packs/{pack}/submission", pack_submissions::store);
            route.delete("/packs/{pack}/submission", pack_submissions::destroy);
            route.get("/packs/{pack}/export", pack_exports::show);
            route.post("/packs/{pack}/publication", pack_publications::store);
            route.delete("/packs/{pack}/publication", pack_publications::destroy);

            route.get("/terms", terms::show);
            route.post("/terms", terms::store);
        });

        route
            .prefix("/admin")
            .middleware(accounts)
            .middleware(ensure_admin)
            .group(|route| {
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
