// Builds resources/catalog/luma.json from a raw sprite export of the LUMA launcher.
// Usage: node scripts/build-catalog.mjs <raw-export.json>
// The launcher writes that file: run its SpriteCatalogExportTest and take
// engine/scene/build/sprite-catalog/raw-export.json.
import { readFileSync, writeFileSync } from 'node:fs';

const CATEGORIES = {
    buildings: ['house', 'windmill', 'cowShed', 'coop', 'well'],
    trees: [
        'tree',
        'treeWithFruit',
        'cherryTree',
        'cherrySapling',
        'orangeTree',
        'orangeTreeWithFruit',
        'pine',
        'sapling',
        'stump',
    ],
    decor: [
        'bench',
        'campfire',
        'fence',
        'hedge',
        'stoneWall',
        'stones',
        'flowers',
        'mushrooms',
        'hayBale',
        'lantern',
        'scarecrow',
        'shrub',
        'chest',
        'crate',
        'cloud',
    ],
    animals: ['cow', 'sheep', 'pig', 'chicken'],
    hud: ['bag', 'coin', 'hand', 'heart', 'hoe', 'move', 'ready', 'shovel', 'star', 'turn'],
};

const LABELS = {
    buildings: 'Buildings',
    trees: 'Trees',
    crops: 'Crops',
    decor: 'Decoration',
    animals: 'Animals',
    pet: 'Pet',
    icons: 'Icons',
    hud: 'Interface',
};

// Sprites that only make sense together: redesigning one of them requires the rest. The frames of an
// animation are not listed here: they are one sprite.
const GROUPS = {
    tree: ['tree', 'treeWithFruit'],
    orangeTree: ['orangeTree', 'orangeTreeWithFruit'],
    berry: ['berryGrowing', 'berryRipe'],
    carrot: ['carrotGrowing', 'carrotRipe', 'carrotIcon'],
    pumpkin: ['pumpkinGrowing', 'pumpkinRipe', 'pumpkinIcon'],
    wheat: ['wheatGrowing', 'wheatRipe', 'wheatIcon'],
    catWalking: ['catWalking', 'catWalkingLeft'],
    catSitting: ['catSitting', 'catSittingLeft'],
    headphones: ['headphones', 'headphonesLeft'],
};

const PET = /^(cat|headphones|desk|mug|wineGlass)/;
const CROP = /(Growing|Ripe)$|^(sprouts|withered)$/;

function categoryOf(name) {
    for (const [category, names] of Object.entries(CATEGORIES)) {
        if (names.includes(name)) return category;
    }
    if (PET.test(name)) return 'pet';
    if (name.endsWith('Icon')) return 'icons';
    if (CROP.test(name)) return 'crops';
    throw new Error(`No category for sprite "${name}"`);
}

function labelOf(name) {
    const words = name.replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
}

function groupOf(name) {
    return Object.keys(GROUPS).find((group) => GROUPS[group].includes(name)) ?? null;
}

const raw = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const order = Object.keys(LABELS);

const slots = raw.sprites
    .map((sprite) => ({
        key: sprite.name,
        label: labelOf(sprite.name),
        category: categoryOf(sprite.name),
        group: groupOf(sprite.name),
        width: sprite.width,
        height: sprite.height,
        frames: sprite.frames.length,
        // How long the launcher holds each frame, in milliseconds.
        holds: sprite.holds,
        // Every frame, one after the other.
        pixels: sprite.frames.join('').toLowerCase(),
    }))
    .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category) || a.key.localeCompare(b.key));

const catalog = {
    // The launcher bumps this whenever a sprite changes size or frames; packs remember the one they were drawn for.
    version: raw.version ?? 1,
    // Pixel value 0 is transparent, so the palette starts at pixel value 1.
    palette: raw.palette.slice(1).map((colour) => `#${colour.toLowerCase()}`),
    categories: order.map((key) => ({ key, label: LABELS[key] })),
    slots,
};

writeFileSync('resources/catalog/luma.json', `${JSON.stringify(catalog)}\n`);
const moving = slots.filter((slot) => slot.frames > 1).length;
console.log(`${slots.length} slots (${moving} that move), ${catalog.palette.length} colours`);
