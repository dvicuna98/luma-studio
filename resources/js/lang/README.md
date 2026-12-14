# Languages

The studio is written in English, in place, and shown in English or Spanish. Each English phrase is the key of
its translation: `lang/es/*.ts` maps it to the Spanish phrase shown instead. A phrase missing there shows in English.

## Writing a phrase

- In a component, read words through `useLanguage()`:
    - `t('Save')` translates a phrase.
    - `t('Delete "{name}"?', { name })` fills its holes.
    - `tn(count, '{count} sprite', '{count} sprites')` picks one or many.
    - `tm(error)` translates a finished message from the server.
    - `date(value)` and `ago(value)` write dates the way the language does.
- Give `t`, `tn` and `msg` a string literal, never a variable or a template, so the catalog test can find it.
- A phrase kept in data (a list of tools, a tour step) is wrapped in `msg('…')` where it is written and passed to
  `t()` where it is shown.
- A sentence is one phrase. Never build one from pieces, since the order of words changes between languages.
  Where part of it is a link or bold, use holes (`{link}`) and split the translated phrase around them, or keep the
  marked words as a phrase of their own when the sentence still reads whole.
- Names that are data (`data-tour`, keys, routes, file names) stay in English and are never translated.

`lib/i18n.test.ts` fails when a phrase marked in the code, a message the server sends, or a sprite name in the
catalog has no Spanish entry, or when a translation's holes do not match its English ones.

## Spanish

Use informal **tú** and neutral Latin American Spanish (*celular*, *computadora*). Keep the words below the same
everywhere.

| English | Spanish |
|---|---|
| pack | pack (el pack, los packs) |
| sprite | sprite |
| redesign | rediseño |
| catalog | catálogo |
| guide | guía |
| tour | tutorial |
| look (snow, own looks) | estilo |
| thing (on the island), item (a sprite of the pack's own) | objeto |
| scene | escena |
| backdrop | fondo |
| actor | actor |
| light | luz |
| picture | imagen |
| drawing | dibujo |
| frame | fotograma |
| hold (of a frame) | duración |
| palette | paleta |
| colour | color |
| theme | tema |
| wallpaper | fondo de pantalla |
| island | isla |
| strip (the 30 % band) | franja |
| page (full-screen scene) | página completa |
| launcher | launcher |
| phone | celular |
| export | exportar |
| publish | publicar |
| send for review | enviar a revisión |
| review | revisión |
| approve / send back | aprobar / devolver |
| creator | creador |
| guest | visitante (an "invitado" would read as someone with an invitation) |
| owner (role) | dueño |
| invitation | invitación |
| coins | monedas |
| seeds, trees, animals, decor | semillas, árboles, animales, decoración |
| Try it (tab) | Pruébalo |

LUMA, LUMA Studio, PNG, WebP, JSON and key names such as Ctrl or Shift stay as they are.
