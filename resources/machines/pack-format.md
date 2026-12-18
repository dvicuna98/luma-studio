# LUMA content packs: the format

A content pack brings new pixel art and places to LUMA, an Android launcher: redrawn island sprites, looks for the island, new things to grow and build, whole scenes, landscapes and thoughts for its point-of-view (POV) scene, and a theme. A pack is data only. LUMA reads its text and its pictures and nothing else: there is no script, no formula, no link it follows and no code it loads.

LUMA reads only what is written here, refuses what breaks it, and skips keys it does not know.

Check your work at any point: `POST {site}/api/check` with a `pack.json` or a `.luma` file as the body. The catalog of sprites is at `{site}/api/catalog`.

## `pack.json`

```json
{
  "format": "luma-content-pack",
  "version": 1,
  "id": "autumn-fair",
  "name": "Autumn fair",
  "author": "Ana",
  "description": "An island in autumn colours.",
  "credits": ["Ana: sprites", "Luis: the cabin"],
  "catalog": 1,
  "colours": [{ "rgb": "#c8642a" }, { "rgb": "#ffd27a", "glow": true }],
  "sprites": [],
  "looks": [],
  "items": [],
  "scenes": [],
  "landscapes": [],
  "thoughts": []
}
```

| Key | What it is |
| --- | --- |
| `format`, `version` | `"luma-content-pack"` and `1`. Anything else, or a higher version, is refused. |
| `id` | 2–32 of `a-z 0-9 -`, starting with a letter or digit. Names the pack's things inside LUMA. |
| `name`, `author`, `description` | Shown in the settings; up to 40, 40 and 200 characters. Longer text is cut. |
| `credits` | Up to 20 lines of up to 60 characters, shown with the pack. |
| `catalog` | The sprite catalog version the pack was drawn for: `1` today. |
| `colours` | The pack's own colours, up to 48. `glow: true` keeps a colour bright at night, as lamps and windows are. |

All lists are optional; a pack may bring only thoughts, or only one sprite. All text is plain: `<`, `>` and control characters are refused, anywhere. JSON nested deeper than 64 levels is refused. Pictures are named by plain relative paths, with no `..`, no backslash, no `:` and no leading `/`, 5 to 80 characters, ending in `.png` or `.webp`.

A pack holds at most 400 sprites, 12 looks, 40 items, 6 scenes, 12 landscapes and 200 thoughts. Two things of one kind may not share an id.

### Pixels

Every drawing is a run of two hex digits per pixel, row by row, top to bottom, with no spaces:

| Value | Colour |
| --- | --- |
| `00` | Transparent. |
| `01`–`7e` | The colour with that value in the island's own palette, as the catalog lists it. These follow the island's light like the launcher's own art; `1b` is a window, lit at night. Values the catalog gives no colour for follow the hour (sky, clouds, stars): leave them be. |
| `7f` | Open sky: where the island has no sky of its own the wallpaper shows through. |
| `80`–`af` | The pack's colour `value - 0x80` from `colours`: `80` is the first, `81` the second. A value with no colour behind it refuses the pack. |

Use the island's palette where it has the colour you need, and the pack's own colours for the rest.

### `sprites`

```json
{ "slot": "house", "look": "snow", "width": 60, "height": 66, "frames": ["…"], "holds": [0] }
```

| Key | What it is |
| --- | --- |
| `slot` | A sprite of the catalog (`house`, `tree`, `catSitting`…), a sprite of one of the pack's items (`item:<item id>:<stage>`), or one of a scene's (`scene:<scene id>:<name>`). |
| `look` | Optional. The look this drawing is for: `meadow`, `snow`, or one of the pack's looks. Without it the drawing is for every look that has none of its own. |
| `width`, `height` | For a catalog sprite, exactly the slot's size in the catalog; at most 128 by 128. |
| `frames` | One drawing per frame, 1 to 8; a still has one. Each is `width × height × 2` hex digits. The catalog says how many frames a slot has. |
| `holds` | How many milliseconds each frame is shown, one per frame. |

A catalog sprite whose size or frame count does not match the catalog is skipped; the rest of the pack still loads. `GET {site}/api/catalog/<slot>` gives the launcher's own drawing to start from. Sprites of one `group` in the catalog only make sense together (a tree with and without fruit): redraw them all.

### `looks`

A look dresses the island: the colours of its ground, its own drawings of sprites and, on the immersive theme, its own wallpaper.

```json
{
  "id": "autumn",
  "names": { "en": "Autumn", "es": "Otoño" },
  "base": "meadow",
  "ground": { "grass": "#b8862e", "grassDark": "#8f6420", "grassLight": "#d8a848" },
  "wallpaper": "pictures/autumn.webp"
}
```

| Key | What it is |
| --- | --- |
| `id` | 2–24 of `a-z 0-9 -`; `meadow` and `snow` are taken. |
| `names` | The look's name by language code (`en`, `es`, `pt`…); `en` is required. Up to 24 characters each. |
| `base` | `meadow` or `snow`: how the island behaves under the look (snow sweeps paths and caps trees). |
| `ground` | Colours, as `#rrggbb`, for `grass`, `grassDark`, `grassLight`, `grassEdge` (the lip of the grass over the rock), `soil`, `soilDark`, `path`, `pathDark`; leave any out to keep the base's. |
| `wallpaper` | Optional picture shown on the immersive theme while the look is worn. Any size up to 4096 pixels a side; a phone's screen is a good size. |

### `items`

New things for the island's store.

```json
{
  "id": "lavender",
  "names": { "en": "Lavender", "es": "Lavanda" },
  "kind": "crop",
  "price": 40,
  "sell": 14,
  "xp": 4,
  "level": 3,
  "growMinutes": 30,
  "regrowMinutes": 0,
  "turns": false
}
```

| Key | What it is |
| --- | --- |
| `id` | 2–24 of `a-z 0-9 -`. |
| `names` | As for looks. |
| `kind` | `crop` (planted on a ploughed plot, picked once), `tree` (gives again and again), `decor` (stands where it is put), `animal` (gives again and again, wanders a little). |
| `price` | Coins to buy, 0–5000. |
| `sell` | Coins a harvest brings, 0–5000; crops, trees and animals only. |
| `xp` | Experience a harvest gives, 0–100. |
| `level` | The island level it is sold from, 1–30. |
| `growMinutes` | Minutes until the first harvest, 1–1440; crops, trees and animals only. |
| `regrowMinutes` | Minutes between later harvests for trees and animals, 1–1440. |
| `turns` | Whether it can be turned to face the other way. |

Numbers outside their range are brought back into it. An item's drawings are sprites with the slot `item:<id>:<stage>`. Every item has `icon` (16 by 16, for the store) and `ripe` (what stands on the island when it is ready, up to 48 by 48). Crops, trees and animals also have `growing`. Each may have up to 8 frames.

### `scenes`

Whole environments for the living scene, like the cosy room.

```json
{
  "id": "cabin",
  "names": { "en": "Cabin", "es": "Cabaña" },
  "backdrop": "pictures/cabin.png",
  "artTop": 112,
  "artHeight": 127,
  "glow": ["#ffd27a"],
  "window": { "colours": ["#9fd4ff", "#7fb8e8"], "x": 92, "y": 20, "width": 60, "height": 62 },
  "lights": [{ "x": 40, "y": 60, "radius": 48, "rgb": "#ffcc88", "upward": 0.5, "night": true }],
  "actors": [{ "sprite": "fire", "x": 120, "y": 90, "when": "always" }],
  "rain": true
}
```

| Key | What it is |
| --- | --- |
| `backdrop` | A PNG, 160–320 wide and 100–400 tall, drawn one pixel to a pixel. Up to 100 colours are kept; past that, the rarest take the nearest of those kept. |
| `artTop`, `artHeight` | The rows of the backdrop that are the place itself. Above and below may be drawn more ceiling and floor: the scene's own page, filling a phone, shows all of it; the strip over the home screen shows only these rows. Without them the whole backdrop is the place. |
| `glow` | Colours of the backdrop that stay bright at night. |
| `window` | Colours of the backdrop, inside the rectangle (in the backdrop's pixels), that show the sky: they follow the hour and the weather, and rain and snow fall on them. |
| `lights` | Up to 8 lights, in the backdrop's pixels: where, how far they reach (4–160), how much of their light goes up (0–1), and whether they shine only at night. |
| `actors` | Up to 16 animated sprites: `sprite` names one of the scene's sprites (the `<name>` of `scene:<scene id>:<name>`, a letter then letters, digits and `-`, up to 64 pixels a side), `x`, `y` their top-left corner counted from the top-left of the place's own rows, `when` one of `always`, `day`, `night`, `rain`, `music`, `charging`, `lowBattery`. |
| `rain` | Whether rain falls past the window when it rains. |

### `landscapes`

Places for the POV scene to look out over, up to 12. LUMA seats the cat or the robot in front, hangs the moon, and adds the mist, the rain and the snow itself.

```json
{
  "id": "harbour",
  "names": { "en": "Harbour", "es": "Puerto" },
  "picture": "landscapes/harbour.png",
  "map": "landscapes/harbour-map.png",
  "moods": ["longing", "selfDoubt"],
  "byDay": false,
  "moon": { "style": "violet", "high": { "x": 290, "y": 80 }, "low": { "x": 222, "y": 250 } },
  "lamp": { "x": 214, "y": 377 },
  "mist": { "rgb": "#6a59ad", "percent": 100 },
  "leaves": 2
}
```

| Key | What it is |
| --- | --- |
| `picture` | Exactly 360 by 540 pixels, opaque. Up to 160 colours are kept. The strip across the home screen shows rows 200 to 440, the whole page all of them. The ledge whoever sits there sits on is at row 400, their middle at column 262: leave that place free. Below row 498 only LUMA's dark `#100c26` is left; a picture that does not end in it is sunk into it from row 418 on. |
| `map` | The same size: for each pixel of the picture, how far it is and what it is (below). |
| `moods` | What the landscape suits, at least one of `longing`, `bonds`, `loneliness`, `courage`, `selfDoubt`, `comparison`, `hurt`, `weariness`, `change`, `purpose`, `screen`, `time`, `adventure`, `wonder`. |
| `byDay` | Whether it is lit by day: its mist is lighter, and bad weather darkens it. False when left out. |
| `moon` | The moon's `style` (`violet`, `silver` or `amber`) and its middle: `high` over the whole page, `low` on the strip; both are required. Left out, there is no moon. |
| `lamp` | Where a warm light glows in the mist. Left out, none does. |
| `mist` | Its colour and its thickness, 0 to 200 per cent of the usual. |
| `leaves` | How many pixels the wind moves the leaves, 0 to 6. |
| `otherHour` | The same place at the other time of day. Left out, the landscape is the same at any hour. |

A landscape can be painted twice, by day and by night. `otherHour` holds the second one: by night where the landscape is `byDay`, by day where it is not. It has a `picture` and a `map`, and may have a `moon`, a `lamp`, a `mist` and `leaves`, all as above. Keep the ledge and the large shapes in the same place in both.

The map is a picture of the same size, never shown. Its red says how far a pixel is, its green what it is; its blue is not read. Values are rounded to the nearest, so a map need not be exact.

| Red | How far | Green | What it is |
| --- | --- | --- | --- |
| 0 | the sky, behind the moon | 0 | nothing that moves |
| 51 | clouds, over the moon | 28 | a star: it twinkles |
| 102 | far | 56 | a small light, as a window: it goes out and comes back |
| 153 | the middle | 168 | falling water |
| 204 | near | 196 | still water: it glimmers |
| 255 | nearest, the ledge | 224 | a leaf: the wind moves it |

### `thoughts`

Lines the POV scene may say, up to 200.

```json
{ "mood": "bonds", "texts": { "en": "Who would you call first?", "es": "¿A quién llamarías primero?" }, "landscape": "harbour" }
```

| Key | What it is |
| --- | --- |
| `mood` | What it is about, one of the moods above. |
| `texts` | The line in each language, up to 80 characters; English is required and stands in for those left out. A longer line refuses the pack. |
| `landscape` | The `id` of the pack's landscape it was written for. Left out, it goes with any that suits its mood. |

## A theme

A pack may carry a `theme.json`, which changes the colours and the wallpaper of the launcher itself. In a `.luma` file LUMA reads two keys of it for pictures: `wallpaper`, and `lookWallpapers` (a wallpaper by look id). The pictures they name may ride in the file too.

## The `.luma` file

A pack travels as one file, `<name>.luma`: a ZIP archive, in this order and with nothing else in it:

1. `pack.json`, as above.
2. `theme.json`, if the pack has a theme.
3. The pictures those two name, each once, under the paths they are named by.

No folders of their own, no notes, no second copy of a file, no file of another kind, and no picture nobody uses: anything the pack does not name refuses the whole file. So does a pack missing a picture it names. Store the files as they are (no compression) or deflate them; nothing else, and no password.

| Limit | |
| --- | --- |
| The file | 32 MB |
| Everything in it, unfolded | 48 MB |
| `pack.json` | 8 MB |
| `theme.json` | 64 KB |
| A picture | 4 MB, and 4096 pixels a side |
| Files in the archive | 160 |
| Packs brought in as files, on one phone | 40 |

In a `.luma` file a path is made of plain names, `[A-Za-z0-9_-][A-Za-z0-9_.-]*`, joined by `/`: no spaces, no `..`, no name starting with a dot, no leading `/`, no backslash. A picture is a PNG or a WebP, and is the one its name says.

With Python, for example:

```python
import zipfile

with zipfile.ZipFile("autumn-fair.luma", "w", zipfile.ZIP_STORED) as luma:
    luma.write("pack.json")                       # first
    luma.write("pictures/autumn.webp")            # then every picture pack.json names, once
    luma.write("pictures/cabin.png")
```

### What LUMA does with it

- **Nothing in it is ever run.** `pack.json` and `theme.json` are read as data by LUMA's own reader, and a picture is only ever decoded as a picture.
- **Only what is listed is let in.** The archive is read from front to back, never by its index, so what LUMA checks is what it keeps.
- **Sizes are counted, not believed.** Each file is cut off at its limit while it is read, whatever size the archive claims.
- **A picture is measured before it is decoded.** Its first bytes must be those of the kind its name says, and the size written there must be within the limit.
- **The person decides, seeing what it is.** Before anything is kept LUMA shows the pack's name, who made it and what it holds. It arrives switched off, like any pack.

A file that is refused is refused whole, with one of four reasons: it is not a `.luma` file or is damaged, it is too large, it holds something a pack may not hold, or the phone already has as many imported packs as it keeps. `{site}/api/check` reads a file the same way and says which, and why.
