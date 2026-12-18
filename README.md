# LUMA Studio

A small web portal for drawing the pixel art of the LUMA launcher: redesign the sprites the launcher ships
with, add new items, and send the result to the owner for review.

Built with [Laravel for Rust](https://laravel.com/rust/docs), Inertia, React, TypeScript and Tailwind, on SQLite.

## Running it

Everything runs in Docker; nothing is installed on the host.

```sh
docker compose up
```

The first start compiles the app, which takes a few minutes. Then open <http://localhost:8000>.

Run the checks inside the container:

```sh
docker compose exec app cargo test
docker compose exec app npm run test
docker compose exec app npm run check
docker compose exec app cargo clippy --all-targets
```

## Deploying

The production image holds the release binary and the built frontend; the database is a SQLite file in a
Docker volume. On a server with Docker:

```sh
git clone git@github.com:dvicuna98/luma-studio.git && cd luma-studio
cp .env.production.example .env.production   # set STUDIO_DOMAIN and APP_URL; with accounts, also the owners and sign-in
docker compose -f docker-compose.prod.yml --env-file .env.production build
docker compose -f docker-compose.prod.yml --env-file .env.production run --rm --no-deps app studio key:generate --show
# paste that key into APP_KEY in .env.production, then:
docker compose -f docker-compose.prod.yml --env-file .env.production up -d
```

Caddy serves HTTPS for `STUDIO_DOMAIN` and renews its certificate by itself; the domain must already point
at the server and ports 80 and 443 must be free. On a server that already runs a reverse proxy, start only
`app` (add `app` at the end of the `up` command) and point that proxy at `127.0.0.1:8000`, or at
another port set with `STUDIO_PORT`.

The server only answers for the host in `APP_URL`; any other host gets a 400. To update, `git pull` and run
the `up -d --build` form of the last command: migrations run on start. To back up, copy the `data` volume.

## Open, or with accounts

The studio runs in one of two ways, chosen with `STUDIO_ACCOUNTS`.

**Open** (`STUDIO_ACCOUNTS=false`, the default). Nobody signs in and nothing needs Firebase. **Open the studio**
on the landing page gives whoever clicks it a corner of their own: a *visitor*, an account with no name and no
address, which their browser is remembered by for as long as its cookie lasts. A visitor draws up to 10 packs
and takes each one out as a `.luma` file. There is no sign-in, no invitation, no sending for review, no
publishing, no store export and no owner's pages: those routes answer 404, and the pages and tours say nothing
of them. The forms of the landing page still work, the one for artists asking to join included. With no inbox
page, the owner reads what arrives from the console:

```sh
docker compose exec app cargo run -- messages
# in production: docker compose -f docker-compose.prod.yml --env-file .env.production exec app studio messages
```

**With accounts** (`STUDIO_ACCOUNTS=true`). Everything the next two sections describe: signing in with Google,
invitations, review, publishing and the owner's pages.

Turning accounts on later loses nobody's work. A visitor who comes back is asked to sign in, and the packs they
drew go to the account they sign in with; until then the packs wait where they are. Turning accounts off again
keeps every account and pack, and hides what an open studio does not have.

Two things to know about an open studio. A visitor's packs are reached through their browser's cookie alone, so
clearing it leaves the packs with nobody to open them; the studio says so and tells visitors to download what
they want to keep. And each new visitor is a row in the database, so the way in is throttled: 6 a minute on the
route, and 20 new visitors a day from one address.

## Signing in

Where the studio has accounts, people sign in with Google through Firebase Authentication. Create a Firebase project, enable Google as a
sign-in provider, register a web app, and copy its settings into `.env` (see the `FIREBASE_*` and
`VITE_FIREBASE_*` entries of `.env.example`). The server verifies every ID token against Google's public keys.

For local development without Firebase, set `STUDIO_DEV_LOGIN=true`: the login page then accepts any email
address. It only works while `APP_ENV=local`.

## Who can do what

| Role | How you get it | Can |
| --- | --- | --- |
| Owner | Your email is in `STUDIO_ADMIN_EMAILS` | Invite creators, review packs, export anything |
| Creator | The owner invited your email | Draw, export, send packs for review |
| Guest | You signed in without an invitation | Draw in a single pack, and take it as a `.luma` file |
| Visitor | You opened a studio that has no accounts | Draw in up to 10 packs, and take each as a `.luma` file |

Set `STUDIO_OPEN_SIGNUP=true` to treat everyone who signs in as a creator.

## How drawings are stored

A sprite is data, not an image file: a list of colours and one colour index per cell (`src/support/artwork.rs`).
The largest sprite, 128 by 128 pixels, takes about 32 KB. A sprite that moves keeps up to 8 frames of one
size, one after the other in the same field, with how long each is shown; together they hold at most 65,536
pixels. Pictures uploaded in the editor are scaled and reduced
to the sprite's size in the browser and never reach the server.

## The launcher's catalog

`resources/catalog/luma.json` lists every sprite of the launcher with its size, and is shared by the server and
the editor. Sprites that move list their frames and how long the launcher holds each. Regenerate it from the
launcher's export, which its `SpriteCatalogExportTest` writes:

```sh
# in the launcher: ./gradlew :engine:core:jvmTest --tests '*SpriteCatalogExportTest*'
node scripts/build-catalog.mjs <launcher>/engine/core/build/sprite-catalog/raw-export.json
```

## Content packs

A pack leaves the studio as a LUMA content pack: one `<name>.lumapack.json` holding the pack as LUMA's
`docs/content-packs.md` lays it down, with its pictures and theme inside. In the launcher's repository,
`tools/content-pack/build-pack.sh <file> [--preview]` builds it into an app players install, and with
`--preview` first draws it with the launcher's own engine. Besides redesigns, a pack may hold:

- **Looks** for the island: ground colours, a wallpaper for the immersive theme, and drawings for that look
  only. A drawing for `snow` replaces the snow the launcher lays on its own sprites in winter.
- **Things**: crops, trees, animals and decorations for the island's store, with their prices and times,
  each with blank drawings for its icon and stages.
- **Scenes**: whole places for the living scene, composed on their backdrop: the window that shows the
  sky, lights that come on at night, and small animated drawings set for moments of the day.
- **Landscapes** for the POV scene, what the cat or the robot looks out over: any picture is framed, cut to few
  colours and given a ledge to sit on, then its map says which parts are near or far and which are water,
  stars, lights or leaves, so the launcher can put its moon, mist, rain and wind between them. The map is
  guessed (`resources/js/lib/landscapeArt.ts`) and corrected by painting. One can have a day and a night, each with
  its picture, map, moon and air, and the launcher changes them with the sun; a first night can be made from the
  day (`resources/js/lib/landscapeHours.ts`).
- **Phrases** for that scene, in English and Spanish, each about one mood. By default the landscape changes to
  suit the day's phrase; one kept for good in the launcher's settings says the phrases written only for it.
- **A theme**, edited with a preview of the home screen in light and dark.
- **Colours that glow at night**, picked in the editor, which also shows the drawing on an island tile
  by day, at dusk and at night.

Colours the launcher has keep its palette places; a pack may bring 48 of its own. The catalog carries the
launcher release's version, packs remember the one they were drawn for, and an export brings a pack up
to date once nothing in it is out of date.

A pack also leaves as one `.luma` file ("Download .luma", `GET /packs/{pack}/luma`), which the launcher brings
in by itself, with no app and no store. Whoever made the pack may take it, invited or not: nothing is published,
and the launcher checks every such file whoever it comes from. The file is a ZIP laid out as the launcher's
`docs/content-packs.md` asks under "A pack as a file" (`src/support/luma_file.rs`): `pack.json` first, then the
theme, then only the pictures they name, each stored as it is. A pack the launcher would refuse, such as one
with a picture over 4096 pixels a side, is not handed out, and says why.

Sending a pack for review asks for the contributor terms (`/terms`) first. The owner publishes approved
packs with notes on what they bring; the credits a creator writes are shown with the pack in the launcher.

## For assistants and scripts

A program can make a pack without the studio's editor, and ask the studio what LUMA would say to it. These doors
are open in both kinds of studio, need no sign-in, set no cookie, and only read: nothing sent in is kept,
written or run.

| | |
| --- | --- |
| `GET /llms.txt` | What LUMA and a pack are, and where the rest is: the page to hand an assistant. |
| `GET /llms-full.txt` | The whole format: `pack.json` key by key, pixels, pictures, the `.luma` file and its limits. |
| `GET /api/catalog`, `/api/catalog/{slot}` | The launcher's sprites with their size, frames and holds, its palette by pixel value, and one sprite's own drawing to start from. |
| `GET /api/format` | Every limit and word of the format as JSON, from the constants the checks use. |
| `POST /api/check` | A `.luma` file or a `pack.json` in the body; the answer says whether LUMA would take it. |
| `POST /mcp` | The same as five tools over the Model Context Protocol. |

```sh
curl --data-binary @autumn.luma -H "Content-Type: application/octet-stream" https://<the studio>/api/check
```

The check (`src/machines/`) reads a file the way the launcher does, not the way the studio writes one: the
archive front to back and never by its index (`zip_stream.rs`), every size counted as it is read and cut off at
its limit, checksums held to, a picture measured by its first bytes before anything else (`picture_claim.rs`),
and `pack.json` by a port of the launcher's `ContentPackParser` that refuses in the same order
(`pack_reader.rs`). The answer has `refusal`, the first thing out of place with one of the launcher's faults
(`not-a-pack-file`, `too-large`, `pack-refused`, `not-allowed`), and `warnings`, what LUMA would take but
skip, cut or show wrong, which a phone never says. When the launcher's reader changes, `pack_reader.rs` and
`resources/machines/pack-format.md` change with it; a test holds the page to the numbers the checks use.

`/mcp` (`src/machines/mcp.rs`) is stateless Streamable HTTP. It answers the protocol's revision of 2026-07-28,
where each request carries its version and there is no handshake, and the older ones that open with
`initialize`; it mints no session and holds no stream, so `GET` is a `405`. A browser page of another site is
refused by its `Origin`. Its tools are `luma_pack_format`, `luma_sprite_catalog`, `luma_sprite`,
`luma_check_pack` and `luma_check_file`. To add it to an assistant, give it the address `https://<the studio>/mcp`
as a remote MCP server (in Claude Code: `claude mcp add --transport http luma https://<the studio>/mcp`).

Reading is held to 60 requests a minute from one address, checks to 20, and a body to the 32 MB a `.luma` file
may be. What these doors say is English for a program to act on, so it is not in the Spanish catalog; the guide's
"With an AI assistant" card, which is for people, is.

## The playground

"Try it" on a pack runs the launcher itself in the page: its scene engine, its island rules and its reader of
content packs, compiled to JavaScript from the launcher's own Kotlin. The island, the pack's scenes and its
landscapes show at their size on a 1080 × 2400 phone, across the top of the home screen or on their own page, at
any hour and in any weather. The island can be played with the pack's things in its shop, with coins to spare
and a clock that can be moved on. The pack comes from `GET /packs/{pack}/playground`, which gives it as an
export would even while it still has problems; a pack the launcher would refuse is shown refused, with the
launcher's reason.

The page of a landscape draws its preview with the same engine, from the picture and the map as they are being
painted. The launcher's own pictures it needs, such as the cat and the moon, come with the module.

The module lives in `resources/js/vendor/luma-playground`, loaded only by those previews. It is built in the
launcher's repository and copied in:

```sh
# in the launcher: ./gradlew :web:playground:playgroundBundle
node scripts/sync-playground.mjs <launcher>/web/playground/build/playground
```

## The editor

Drawing happens in a desktop-style editor: a toolbar (move, marquee, magic wand, pencil, eraser, lighten/darken,
fill, eyedropper, line, rectangle, ellipse, hand, zoom), an options bar for the tool in use, menus, and panels for
colour, swatches, preview, canvas and history. It has selections that can be moved, copied and pasted, mirrored
drawing, pixel-perfect strokes, undo history, a strip of frames with playback and onion skin for sprites that
move, and a picture importer that frames a picture and reduces its
colours in the browser. Press `?` in the editor for the shortcuts.

## The landing page and messages

Visitors who are not signed in get the landing page at `/` (signed-in users find it at `/about`). It explains
the launcher and the studio, and carries two forms that post to `/messages`: artists asking to join, and
feedback (a suggestion, or a bug with the steps to reproduce it).

Messages are stored in the studio's own database and read by the owner under **Messages**, where a bug can be
copied as a ready-made issue for a private tracker and an artist can be invited in one click. Nothing is sent
to an outside service. An open studio keeps the forms and has no owner's pages: there the `messages` console
command prints what is still open.

The form is open to the public, so it is guarded:

- 8 posts a minute per address and 400 an hour overall on the route; 5 accepted messages an hour and 15 a day
  per address.
- Every field has a length limit; markup and control characters are refused; links must be `http(s)`.
- A hidden field catches bots, which are thanked and not stored.
- Text is stored as written and always shown escaped; links open with `noopener noreferrer nofollow`.

Behind a reverse proxy, configure the trusted proxies so the limits see the visitor's address and not the proxy's.

## Guided tours

A first visit offers a one-minute tour of the essentials, and each tour ends by offering the rest: the studio, a
pack, its landscapes and phrases, the page of a landscape, and five tours of the editor. They are always under
the help button, and what a person has taken is kept in their browser. Tours are plain data in
`resources/js/lib/tours.ts`; a step points at an element by its `data-tour` name and may open a section of the
pack first, and `resources/js/components/tour/TourHost.tsx` draws them. A step marked `only: 'accounts'` or
`only: 'open'` is shown in that kind of studio alone, so an open studio is never told about review.

## Design system

The interface follows the launcher's design system: soft surfaces moulded by two shadows, glass panes with a lit
rim, and the same colour tokens and motion curves, in light and dark. The tokens and component classes live in
`resources/css/app.css`; the React building blocks in `resources/js/components/ui.tsx`.

## Layout

- `src/support/` — domain rules with no framework in them: artwork, safe names, the catalog.
- `src/actions/` — operations: signing in, checking, submitting, reviewing and exporting packs.
- `src/machines/` — the studio for programs: the launcher's reader ported, the checks, the catalog and the MCP endpoint.
- `src/services/` — the identity provider contract and its Firebase implementation.
- `src/models/` — models, their policies and factories.
- `src/http/handlers/` — one module per resource.
- `resources/js/lib/` — drawing, colour and picture-import logic, free of React.
- `resources/js/components/editor/` — the editor: tools, gestures, canvas and panels.
- `tests/` — HTTP tests per resource.
