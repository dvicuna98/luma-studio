import type { Catalog } from '@/lib/i18n';

/** What the server says: validation errors, toasts and what keeps a pack from being sent. */
export default {
    // What keeps a pack from being exported or sent.
    'The pack has nothing in it yet.': 'El pack todavía está vacío.',
    '"{name}" has a damaged drawing. Open it and save it again.':
        '"{name}" tiene un dibujo dañado. Ábrelo y vuelve a guardarlo.',
    '"{name}" is empty.': '"{name}" está vacío.',
    'Frame {frame} of "{name}" is empty.': 'El fotograma {frame} de "{name}" está vacío.',
    '"{name}" is a drawing of its own: add it as one of the pack\'s things to bring it to the launcher.':
        '"{name}" es un dibujo propio: agrégalo como uno de los objetos del pack para llevarlo al launcher.',
    '"{name}" is drawn for a look the pack no longer has.':
        '"{name}" está dibujado para un estilo que el pack ya no tiene.',
    '"{name}" is no longer a sprite of the launcher. Remove it and redesign the one that took its place.':
        '"{name}" ya no es un sprite del launcher. Quítalo y rediseña el que ocupó su lugar.',
    '"{name}" must be {width}x{height} pixels.': '"{name}" debe medir {width}x{height} píxeles.',
    '"{name}" must have {frames} frames.': '"{name}" debe tener {frames} fotogramas.',
    '"{name}" is missing: it goes together with the rest of its set.':
        'Falta "{name}": va junto con el resto de su conjunto.',
    '"{thing}" has no {stage} drawing yet.': '"{thing}" todavía no tiene el dibujo de la etapa "{stage}".',
    'Scene "{scene}" has no backdrop yet.': 'La escena "{scene}" todavía no tiene fondo.',
    'Scene "{scene}" names a backdrop the pack no longer has.':
        'La escena "{scene}" usa un fondo que el pack ya no tiene.',
    'Scene "{scene}" places "{sprite}", which is not drawn yet.':
        'La escena "{scene}" coloca "{sprite}", que todavía no está dibujado.',
    'Look "{look}" names a wallpaper the pack no longer has.':
        'El estilo "{look}" usa un fondo de pantalla que el pack ya no tiene.',
    "The drawings use {own} colours the launcher does not have; a pack may bring {max}. Reuse the launcher's colours or merge close ones.":
        'Los dibujos usan {own} colores que el launcher no tiene; un pack puede traer {max}. Reutiliza los colores del launcher o une los parecidos.',

    // Toasts.
    'Invitation added.': 'Invitación agregada.',
    'Message deleted.': 'Mensaje eliminado.',
    'Pack approved.': 'Pack aprobado.',
    'Pack sent back.': 'Pack devuelto.',
    'Thank you. Your message reached us.': 'Gracias. Tu mensaje nos llegó.',
    'The studio was opened many times from here today. Please try again tomorrow.':
        'El estudio se abrió muchas veces desde aquí hoy. Inténtalo de nuevo mañana.',
    'The studio now asks you to sign in. What you made comes with you.':
        'El estudio ahora te pide iniciar sesión. Lo que hiciste viene contigo.',
    'Published.': 'Publicado.',
    'Accept the contributor terms before sending a pack.':
        'Acepta los términos para colaboradores antes de enviar un pack.',
    'Sent for review.': 'Enviado a revisión.',
    'Theme saved.': 'Tema guardado.',
    'Saved.': 'Guardado.',
    'Thank you.': 'Gracias.',

    // Validation.
    'Tell the creator what to change.': 'Dile al creador qué debe cambiar.',
    'You have sent several messages already. Please try again later.':
        'Ya enviaste varios mensajes. Vuelve a intentarlo más tarde.',
    'Use 2 to 32 letters, numbers, spaces, hyphens or underscores, starting with a letter or number.':
        'Usa de 2 a 32 letras, números, espacios, guiones o guiones bajos, empezando con una letra o un número.',
    'You have reached the number of packs your account can hold.':
        'Llegaste al número de packs que tu cuenta puede tener.',
    'Say how many minutes it takes to grow, from 1 to 1440.': 'Indica cuántos minutos tarda en crecer, de 1 a 1440.',
    'Say how many minutes it takes to give again, from 1 to 1440.':
        'Indica cuántos minutos tarda en volver a dar, de 1 a 1440.',
    'Use 2 to 24 lower-case letters, numbers or hyphens, starting with a letter or number.':
        'Usa de 2 a 24 letras minúsculas, números o guiones, empezando con una letra o un número.',
    'The pack already has a thing of this name.': 'El pack ya tiene un objeto con este nombre.',
    'Things on the island are 16 to 48 pixels on each side.':
        'Los objetos de la isla miden de 16 a 48 píxeles por lado.',
    'This pack is full.': 'Este pack está lleno.',
    'A thing keeps its kind; remove it and add it again as another kind.':
        'Un objeto conserva su tipo; quítalo y vuelve a agregarlo como otro tipo.',
    'Give each colour as role=#rrggbb.': 'Escribe cada color como rol=#rrggbb.',
    '"{role}" is not a colour of the ground the launcher knows.':
        '"{role}" no es un color del suelo que el launcher conozca.',
    'Upload the picture first.': 'Primero sube la imagen.',
    'The pack already has a look of this name.': 'El pack ya tiene un estilo con este nombre.',
    'This pack holds as many pictures as it can.': 'Este pack ya tiene todas las imágenes que puede tener.',
    'Use a PNG or WebP picture.': 'Usa una imagen PNG o WebP.',
    'Use a picture of at most 4096 pixels a side.': 'Usa una imagen de 4096 píxeles por lado como máximo.',
    'The pack names the picture {path}, which it no longer has.': 'El pack usa la imagen {path}, que ya no tiene.',
    'The picture {path} has a name a .luma file cannot carry. Rename it.':
        'La imagen {path} tiene un nombre que un archivo .luma no puede llevar. Cámbiale el nombre.',
    'The picture {path} is larger than 4 MB.': 'La imagen {path} pesa más de 4 MB.',
    'The picture {path} is larger than {max} pixels a side.': 'La imagen {path} mide más de {max} píxeles por lado.',
    'The picture {path} is not the PNG or WebP its name says.':
        'La imagen {path} no es el PNG o WebP que dice su nombre.',
    'The pack is larger than the 32 MB a .luma file may be.':
        'El pack pesa más de los 32 MB que puede tener un archivo .luma.',
    'Picture "{path}" is larger than {max} pixels a side. Replace it with a smaller one.':
        'La imagen "{path}" mide más de {max} píxeles por lado. Cámbiala por una más pequeña.',
    'Picture "{path}" has a name LUMA cannot keep. Remove it and add it again with another name.':
        'La imagen "{path}" tiene un nombre que LUMA no puede guardar. Quítala y vuelve a añadirla con otro nombre.',
    'The picture cannot be read.': 'No se puede leer la imagen.',
    'Name the picture with letters and numbers.': 'Ponle a la imagen un nombre con letras y números.',
    'The pack already has a picture of this name.': 'El pack ya tiene una imagen con este nombre.',
    'The pack already has a scene of this name.': 'El pack ya tiene una escena con este nombre.',
    'Give the window a place and a size inside the backdrop.':
        'Dale a la ventana un lugar y un tamaño dentro del fondo.',
    'Pick the colours of the backdrop that show the sky.': 'Elige los colores del fondo que muestran el cielo.',
    'Lights are a list.': 'Las luces son una lista.',
    'A scene has at most {max} lights.': 'Una escena tiene como máximo {max} luces.',
    'Each light needs a place and a reach from 4 to 160 pixels.':
        'Cada luz necesita un lugar y un alcance de 4 a 160 píxeles.',
    "Each light's colour is #rrggbb.": 'El color de cada luz es #rrggbb.',
    'Actors are a list.': 'Los actores son una lista.',
    'A scene has at most {max} actors.': 'Una escena tiene como máximo {max} actores.',
    "Each actor names one of the scene's drawings.": 'Cada actor usa uno de los dibujos de la escena.',
    'Each actor needs a place.': 'Cada actor necesita un lugar.',
    '"{moment}" is not a moment the launcher knows.': '"{moment}" no es un momento que el launcher conozca.',
    'Upload the backdrop first.': 'Primero sube el fondo.',
    'A backdrop is a PNG from 160 to 320 pixels wide and 100 to 400 tall.':
        'Un fondo es un PNG de 160 a 320 píxeles de ancho y de 100 a 400 de alto.',
    'This is not valid JSON.': 'Esto no es JSON válido.',
    'The theme is not valid JSON.': 'El tema no es JSON válido.',
    'This is not a theme file the launcher reads.': 'Este no es un archivo de tema que el launcher pueda leer.',
    'Give the theme a name of up to 40 characters.': 'Ponle al tema un nombre de hasta 40 caracteres.',
    'The theme names {path}, which the pack does not carry.': 'El tema usa {path}, que el pack no incluye.',
    'We could not confirm your sign-in. Please try again.':
        'No pudimos confirmar tu inicio de sesión. Vuelve a intentarlo.',
    'The launcher has no such sprite.': 'El launcher no tiene ese sprite.',
    'The pack has no such look.': 'El pack no tiene ese estilo.',
    'This sprite is already in the pack.': 'Este sprite ya está en el pack.',
    'This name is already in use.': 'Este nombre ya está en uso.',
    'Choose one of the categories.': 'Elige una de las categorías.',
    'Give the item a width and a height.': 'Dale al objeto un ancho y un alto.',
    'Each side must be between {min} and {max} pixels.': 'Cada lado debe medir entre {min} y {max} píxeles.',
    'Each side must be between {min} and 64 pixels.': 'Cada lado debe medir entre {min} y 64 píxeles.',
    'The pack has no such scene.': 'El pack no tiene esa escena.',
    'Use letters, numbers and hyphens, starting with a letter.':
        'Usa letras, números y guiones, empezando con una letra.',
    'Give the drawing a width and a height.': 'Dale al dibujo un ancho y un alto.',
    'The scene already has a drawing of this name.': 'La escena ya tiene un dibujo con este nombre.',
    'The launcher shows this sprite in {frames} frames.': 'El launcher muestra este sprite en {frames} fotogramas.',

    // Drawings the server cannot take.
    'The sprite must be between 1 and {max} pixels on each side.':
        'El sprite debe medir entre 1 y {max} píxeles por lado.',
    'A sprite has between 1 and {max} frames.': 'Un sprite tiene entre 1 y {max} fotogramas.',
    'The frames of a sprite hold at most {max} pixels together. Use fewer frames or a smaller sprite.':
        'Los fotogramas de un sprite suman como máximo {max} píxeles. Usa menos fotogramas o un sprite más pequeño.',
    'Each frame is shown for {min} to {max} milliseconds.': 'Cada fotograma se muestra de {min} a {max} milisegundos.',
    'A sprite can use at most {max} colours.': 'Un sprite puede usar como máximo {max} colores.',
    'Colours must be written as #rrggbb.': 'Los colores se escriben como #rrggbb.',
    "The drawing does not match the sprite's size.": 'El dibujo no coincide con el tamaño del sprite.',
    'The drawing contains something that is not a pixel.': 'El dibujo contiene algo que no es un píxel.',
    'The drawing uses a colour that is not in its palette.': 'El dibujo usa un color que no está en su paleta.',
} satisfies Catalog;
