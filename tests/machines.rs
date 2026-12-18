//! The studio's doors for programs: open to anyone, with accounts or without, and read-only.

use std::collections::BTreeMap;

use app::support::luma_file;
use app::testing::create_open;
use laravel::testing::prelude::*;
use serde_json::Value;

const MODERN: &str = "2026-07-28";

fn pack() -> Value {
    json!({
        "format": "luma-content-pack",
        "version": 1,
        "id": "quiet-hours",
        "name": "Quiet hours",
        "author": "Ana",
        "catalog": 1,
        "thoughts": [{ "mood": "time", "texts": { "en": "What would you do with one more hour?" } }]
    })
}

/// A request as a client of the protocol's current revision sends it.
fn call(method: &str, mut params: Value) -> Value {
    params["_meta"] = json!({
        "io.modelcontextprotocol/protocolVersion": MODERN,
        "io.modelcontextprotocol/clientCapabilities": {},
    });
    json!({ "jsonrpc": "2.0", "id": 1, "method": method, "params": params })
}

#[laravel::test]
async fn the_page_for_programs_says_where_everything_is(app: Application) {
    let response = app.get("/llms.txt").await;

    response
        .assert_ok()
        .assert_header_contains("content-type", "text/plain")
        .assert_header_missing("set-cookie")
        .assert_see("# LUMA Studio")
        .assert_see("/api/check")
        .assert_see("/mcp")
        .assert_dont_see("{site}");
    app.get("/llms-full.txt")
        .await
        .assert_ok()
        .assert_see("luma-content-pack")
        .assert_dont_see("{site}");
}

#[laravel::test(app = create_open)]
async fn the_catalog_is_open_to_anyone(app: Application) {
    app.get("/api/catalog")
        .await
        .assert_ok()
        .assert_header_missing("set-cookie")
        .assert_json_count_at("sprites", 75)
        .assert_json_path("palette.5.value", "06");
    app.get("/api/catalog?category=pet")
        .await
        .assert_ok()
        .assert_json_path("sprites.0.category", "pet");
    app.get("/api/catalog/house")
        .await
        .assert_ok()
        .assert_json_path("width", 60)
        .assert_json_count_at("frames_hex", 1);
    app.get("/api/catalog/spaceship").await.assert_not_found();
    app.get("/api/format")
        .await
        .assert_ok()
        .assert_json_path("file.max_bytes", 32 * 1024 * 1024)
        .assert_json_path("landscape.width", 360);
}

#[laravel::test]
async fn a_pack_json_is_checked_without_signing_in(app: Application) {
    app.post("/api/check")
        .header("content-type", "application/json")
        .body(pack().to_string())
        .await
        .assert_ok()
        .assert_json_path("read_as", "pack.json")
        .assert_json_path("accepted", true)
        .assert_json_path("pack.id", "quiet-hours")
        .assert_json_path("pack.thoughts", 1);

    let mut broken = pack();
    broken["thoughts"][0]["mood"] = json!("joy");
    app.post("/api/check")
        .body(broken.to_string())
        .await
        .assert_ok()
        .assert_json_path("accepted", false)
        .assert_json_path("refusal.fault", "pack-refused");
    app.assert_database_count("packs", 0).await;
}

#[laravel::test(app = create_open)]
async fn a_luma_file_is_checked_whatever_it_is_sent_as(app: Application) {
    let file = luma_file::archive(pack().to_string().as_bytes(), None, &BTreeMap::new()).unwrap();

    for kind in [
        "application/octet-stream",
        "application/x-www-form-urlencoded",
        "application/zip",
    ] {
        app.post("/api/check")
            .header("content-type", kind)
            .body(file.clone())
            .await
            .assert_ok()
            .assert_json_path("read_as", "luma-file")
            .assert_json_path("accepted", true)
            .assert_json_path("files.0.name", "pack.json");
    }
    app.post("/api/check")
        .body(&b"MZ\x90\0this is a program, not a pack"[..])
        .await
        .assert_ok()
        .assert_json_path("accepted", false)
        .assert_json_path("refusal.fault", "not-a-pack-file");
}

#[laravel::test]
async fn the_tools_answer_each_request_by_itself(app: Application) {
    app.post("/mcp")
        .header("content-type", "application/json")
        .header("mcp-protocol-version", MODERN)
        .header("mcp-method", "tools/list")
        .body(call("tools/list", json!({})).to_string())
        .await
        .assert_ok()
        .assert_header_contains("content-type", "application/json")
        .assert_header_missing("set-cookie")
        .assert_json_count_at("result.tools", 5)
        .assert_json_path("result.resultType", "complete");

    let arguments = json!({ "name": "luma_check_pack", "arguments": { "pack_json": pack().to_string() } });
    app.post("/mcp")
        .header("content-type", "application/json")
        .header("mcp-protocol-version", MODERN)
        .header("mcp-method", "tools/call")
        .header("mcp-name", "luma_check_pack")
        .body(call("tools/call", arguments.clone()).to_string())
        .await
        .assert_ok()
        .assert_json_path("result.structuredContent.accepted", true)
        .assert_json_path("result.isError", false);

    // Headers that say something else than the body are turned away.
    app.post("/mcp")
        .header("content-type", "application/json")
        .header("mcp-protocol-version", MODERN)
        .header("mcp-method", "tools/call")
        .header("mcp-name", "luma_sprite")
        .body(call("tools/call", arguments).to_string())
        .await
        .assert_status(400)
        .assert_json_path("error.code", -32020);
}

#[laravel::test(app = create_open)]
async fn older_clients_are_greeted_first(app: Application) {
    let hello = json!({
        "jsonrpc": "2.0", "id": 0, "method": "initialize",
        "params": { "protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": { "name": "old", "version": "1" } },
    });
    app.post("/mcp")
        .header("content-type", "application/json")
        .body(hello.to_string())
        .await
        .assert_ok()
        .assert_json_path("result.protocolVersion", "2025-06-18")
        .assert_json_path("result.serverInfo.name", "luma-studio")
        .assert_header_missing("mcp-session-id");

    app.post("/mcp")
        .header("content-type", "application/json")
        .header("mcp-protocol-version", "2025-06-18")
        .body(json!({ "jsonrpc": "2.0", "method": "notifications/initialized" }).to_string())
        .await
        .assert_status(202);
    app.post("/mcp")
        .header("content-type", "application/json")
        .header("mcp-protocol-version", "2025-06-18")
        .body(json!({ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }).to_string())
        .await
        .assert_ok()
        .assert_json_count_at("result.tools", 5);
}

#[laravel::test]
async fn the_tools_are_closed_to_other_sites_pages_and_to_anything_but_post(app: Application) {
    let body = json!({ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }).to_string();

    app.post("/mcp")
        .header("content-type", "application/json")
        .header("origin", "https://evil.example")
        .body(body.clone())
        .await
        .assert_forbidden();
    app.post("/mcp")
        .header("content-type", "application/json")
        .header("origin", "http://localhost:6274")
        .body(body)
        .await
        .assert_ok();
    app.post("/mcp")
        .header("content-type", "application/json")
        .body("{ not json")
        .await
        .assert_status(400)
        .assert_json_path("error.code", -32700);
    app.get("/mcp").await.assert_status(405).assert_header("allow", "POST");
    app.delete("/mcp").await.assert_status(405);
}
