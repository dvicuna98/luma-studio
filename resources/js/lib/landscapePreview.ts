// A landscape shown by the launcher's own engine, as a phone would, before it is even saved.

import { encodeMap, HEIGHT, WIDTH } from './landscape';
import type { LandscapeArt, LandscapeHour } from './landscapeHours';
import { fetchPicture } from './pictures';
import { argbOf, loadPlayground, type PlaygroundModule } from './playground';
import type { LandscapeAir, Names } from '@/types';

export type Engine = InstanceType<PlaygroundModule['LumaPlayground']>;

/** A landscape as it is being worked on, with all the launcher needs to show it. */
export interface LandscapeDraft {
    names: Names;
    moods: readonly string[];
    by_day: boolean;
    /** The hour it was painted at: the day where it is `by_day`, the night where it is not. */
    painted: LandscapeHour;
    /** The opposite hour; null when it is the same at any. */
    other: LandscapeHour | null;
}

const KEY = 'preview';
const PAINTED = `landscapes/${KEY}`;
const OTHER = `landscapes/${KEY}/other`;

/** One hour as the launcher reads it, its files named after `path`. */
const hourOf = (path: string, air: LandscapeAir) => ({
    picture: `${path}.png`,
    map: `${path}-map.png`,
    mist: { rgb: air.mist_rgb, percent: air.mist_percent },
    leaves: air.leaves,
    ...(air.moon && { moon: air.moon }),
    ...(air.lamp && { lamp: air.lamp }),
});

/** A pack holding nothing but this landscape, in the form the launcher reads. */
export function packWith({ names, moods, by_day, painted, other }: LandscapeDraft): string {
    return JSON.stringify({
        format: 'luma-content-pack',
        version: 1,
        id: KEY,
        name: 'Preview',
        author: 'LUMA Studio',
        description: '',
        credits: [],
        catalog: 1,
        colours: [],
        sprites: [],
        looks: [],
        items: [],
        scenes: [],
        landscapes: [
            {
                id: KEY,
                names: { en: names.en || 'Preview' },
                // One that suits nothing yet is refused, but can be looked at.
                moods: moods.length > 0 ? moods : ['wonder'],
                byDay: by_day,
                ...hourOf(PAINTED, painted.air),
                ...(other && { otherHour: hourOf(OTHER, other.air) }),
            },
        ],
        thoughts: [],
    });
}

const OWN = import.meta.glob<string>('../vendor/luma-playground/*.png', {
    eager: true,
    query: '?url',
    import: 'default',
});

/** Gives the engine the launcher's own pictures a landscape is shown with: the moons, the cat and the robot. */
export async function giveOwnPictures(engine: Engine): Promise<void> {
    await Promise.all(
        engine.ownPicturesWanted().map(async (path) => {
            const name = path.split('/').pop();
            const url = Object.entries(OWN).find(([file]) => file.endsWith(`/${name}`))?.[1];
            if (!url) return;

            const picture = await fetchPicture(url);
            engine.putOwnPicture(path, picture.width, picture.height, argbOf(picture.rgba));
        }),
    );
}

export async function newPreview(): Promise<Engine> {
    const { LumaPlayground } = await loadPlayground();
    const engine = new LumaPlayground();
    await giveOwnPictures(engine);

    return engine;
}

/** Shows the landscape as the strip or over the whole page. Returns what is wrong with it, in English, or null. */
export function showIn(engine: Engine, draft: LandscapeDraft, page: boolean): string | null {
    const refused = engine.loadPack(packWith(draft));
    if (refused) return refused;

    const put = (path: string, { picture, map }: LandscapeArt) => {
        engine.putPicture(`${path}.png`, WIDTH, HEIGHT, argbOf(picture));
        engine.putPicture(`${path}-map.png`, WIDTH, HEIGHT, argbOf(encodeMap(map)));
    };
    put(PAINTED, draft.painted.art);
    if (draft.other) put(OTHER, draft.other.art);
    const [landscape] = engine.landscapes();

    return landscape ? (engine.showLandscape(landscape.key, page) ?? null) : null;
}
