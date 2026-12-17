// A landscape shown by the launcher's own engine, as a phone would, before it is even saved.

import { encodeMap, HEIGHT, WIDTH, type LandscapeMap } from './landscape';
import { fetchPicture } from './pictures';
import { argbOf, loadPlayground, type PlaygroundModule } from './playground';
import type { LandscapeMoon, Names, Spot } from '@/types';

export type Engine = InstanceType<PlaygroundModule['LumaPlayground']>;

/** What the launcher needs to know of a landscape besides its picture and map. */
export interface LandscapeDetails {
    names: Names;
    moods: readonly string[];
    by_day: boolean;
    moon: LandscapeMoon | null;
    lamp: Spot | null;
    mist_rgb: string;
    mist_percent: number;
    leaves: number;
}

const KEY = 'preview';
const PICTURE = `landscapes/${KEY}.png`;
const MAP = `landscapes/${KEY}-map.png`;

/** A pack holding nothing but this landscape, in the form the launcher reads. */
export function packWith(details: LandscapeDetails): string {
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
                names: { en: details.names.en || 'Preview' },
                picture: PICTURE,
                map: MAP,
                // One that suits nothing yet is refused, but can be looked at.
                moods: details.moods.length > 0 ? details.moods : ['wonder'],
                byDay: details.by_day,
                mist: { rgb: details.mist_rgb, percent: details.mist_percent },
                leaves: details.leaves,
                ...(details.moon && { moon: details.moon }),
                ...(details.lamp && { lamp: details.lamp }),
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
export function showIn(
    engine: Engine,
    details: LandscapeDetails,
    picture: Uint8ClampedArray,
    map: LandscapeMap,
    page: boolean,
): string | null {
    const refused = engine.loadPack(packWith(details));
    if (refused) return refused;

    engine.putPicture(PICTURE, WIDTH, HEIGHT, argbOf(picture));
    engine.putPicture(MAP, WIDTH, HEIGHT, argbOf(encodeMap(map)));
    const [landscape] = engine.landscapes();

    return landscape ? (engine.showLandscape(landscape.key, page) ?? null) : null;
}
