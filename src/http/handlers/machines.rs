//! The studio's doors for programs: the pages that explain the format, the catalog and the checks
//! as JSON, and the same as tools over the Model Context Protocol. All of them are open, and none
//! of them keeps what it is sent.

use laravel::axum::body::Bytes;
use laravel::axum::http::HeaderMap;
use laravel::prelude::*;
use laravel::routing::Params;
use serde_json::{Value, json};
use tokio::sync::Semaphore;

use crate::machines::mcp::{self, Call};
use crate::machines::{check, reference};

const TEXT: &str = "text/plain; charset=utf-8";
const MARKDOWN: &str = "text/markdown; charset=utf-8";
const JSON: &str = "application/json";

/// How many packs are read at once. A check holds a whole file and what it unfolds into in memory,
/// so the others wait their turn.
static CHECKS: Semaphore = Semaphore::const_new(2);

/// `/llms.txt`: what the studio is and how a program uses it.
pub async fn guide(request: Request) -> Response {
    reference::guide(&request.origin()).with_header("content-type", TEXT)
}

/// `/llms-full.txt`: the whole pack format.
pub async fn format(request: Request) -> Response {
    reference::format(&request.origin()).with_header("content-type", MARKDOWN)
}

/// The launcher's sprites and palette; `?category=` gives one category.
pub async fn catalog(request: Request) -> Json<Value> {
    let query = request.uri().query().unwrap_or_default();
    let category = query
        .split('&')
        .find_map(|pair| pair.strip_prefix("category="))
        .filter(|category| !category.is_empty());

    Json(reference::catalog(&request.origin(), category))
}

/// One sprite with the launcher's own drawing.
pub async fn sprite(Params(slot): Params<String>) -> laravel::Result<Json<Value>> {
    reference::sprite(&slot).map(Json).ok_or_else(|| laravel::abort(404))
}

/// The numbers and the words of the format.
pub async fn rules() -> Json<Value> {
    Json(reference::rules())
}

/// Says what LUMA would do with the `.luma` file or the `pack.json` in the body.
pub async fn inspect(body: Bytes) -> laravel::Result<Json<check::Report>> {
    unhurried(move || check::check(&body)).await.map(Json)
}

/// The Model Context Protocol endpoint: one JSON-RPC message in, one answer out.
pub async fn tools(headers: HeaderMap, body: Bytes) -> Response {
    let header = |name: &str| headers.get(name).and_then(|value| value.to_str().ok());
    let site = site_of(&headers);
    if !mcp::origin_allowed(header("origin"), &site) {
        let refused = json!({
            "jsonrpc": "2.0",
            "error": { "code": -32600, "message": "This page may not call the studio's tools." },
        });
        return Json(refused).with_status(403);
    }

    let (version, method, name) = (
        header("mcp-protocol-version").map(str::to_string),
        header("mcp-method").map(str::to_string),
        header("mcp-name").map(str::to_string),
    );
    let answered = unhurried(move || {
        mcp::answer(&Call {
            body: &body,
            version: version.as_deref(),
            method: method.as_deref(),
            name: name.as_deref(),
            site: &site,
        })
    })
    .await;
    let Ok(reply) = answered else {
        return "".with_status(500);
    };
    match reply.body {
        Some(body) => body
            .to_string()
            .with_status(reply.status)
            .with_header("content-type", JSON),
        None => "".with_status(reply.status),
    }
}

/// Runs work that reads a whole pack off the threads that answer requests, a few at a time.
async fn unhurried<T: Send + 'static>(work: impl FnOnce() -> T + Send + 'static) -> laravel::Result<T> {
    let _turn = CHECKS.acquire().await.map_err(|_| laravel::abort(503))?;
    tokio::task::spawn_blocking(work).await.map_err(|_| laravel::abort(500))
}

/// Where the studio was reached: as the proxy in front of it says, or else as the request does.
/// The headers of proxies that are not trusted are gone by the time a handler runs.
fn site_of(headers: &HeaderMap) -> String {
    let first = |name: &str| {
        headers
            .get(name)
            .and_then(|value| value.to_str().ok())
            .and_then(|value| value.split(',').next())
            .map(str::trim)
            .filter(|value| !value.is_empty())
    };
    let scheme = first("x-forwarded-proto")
        .filter(|scheme| matches!(*scheme, "http" | "https"))
        .unwrap_or("http");
    let host = first("x-forwarded-host")
        .or_else(|| first("host"))
        .filter(|host| {
            host.chars()
                .all(|letter| letter.is_ascii_alphanumeric() || matches!(letter, '.' | '-' | ':' | '[' | ']'))
        })
        .unwrap_or("localhost");

    format!("{scheme}://{host}")
}

/// The endpoint holds no stream to listen on and no session to end.
pub async fn tools_closed() -> Response {
    "This is a Model Context Protocol endpoint: POST JSON-RPC to it. /llms.txt says what it offers.\n"
        .with_status(405)
        .with_header("allow", "POST")
}
