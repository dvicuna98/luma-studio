type Nullable<T> = T | null | undefined
declare function KtSingleton<T>(): T & (abstract new() => any);
export declare class LumaPlayground {
    constructor();
    get lookWorn(): string;
    set lookWorn(value: string);
    get landscapeShown(): Nullable<string>;
    set landscapeShown(value: Nullable<string>);
    get sitter(): string;
    set sitter(value: string);
    get sceneShown(): Nullable<string>;
    set sceneShown(value: Nullable<string>);
    get hour(): number;
    set hour(value: number);
    get weather(): string;
    set weather(value: string);
    get frameWidth(): number;
    get frameHeight(): number;
    get pixelSize(): number;
    loadPack(json: string): Nullable<string>;
    clearPack(): void;
    get packName(): Nullable<string>;
    picturesWanted(): Array<string>;
    putPicture(path: string, width: number, height: number, argb: Int32Array): void;
    looks(): Array<PlaygroundLook>;
    wearLook(key: string): boolean;
    shop(): Array<PlaygroundThing>;
    thingIcon(name: string): PlaygroundPicture;
    holdTool(tool: string): void;
    holdThing(name: string): void;
    sell(name: Nullable<string>): void;
    expand(): void;
    resetIsland(): void;
    skipMinutes(minutes: number): void;
    status(): PlaygroundStatus;
    showIsland(page: boolean): void;
    scenes(): Array<PlaygroundScene>;
    showScene(key: string, page: boolean): Nullable<string>;
    landscapes(): Array<PlaygroundLandscape>;
    thoughts(language: string): Array<PlaygroundThought>;
    ownPicturesWanted(): Array<string>;
    putOwnPicture(path: string, width: number, height: number, argb: Int32Array): void;
    showLandscape(key: string, page: boolean): Nullable<string>;
    get ledgeRow(): number;
    frame(uptimeMillis: number): Nullable<Int32Array>;
    tap(x: number, y: number): boolean;
    grab(x: number, y: number): boolean;
    drag(x: number, y: number): boolean;
    pan(dx: number, dy: number): boolean;
}
export declare namespace LumaPlayground {
    /** @deprecated $metadata$ is used for internal purposes, please don't use it in your code, because it can be removed at any moment */
    namespace $metadata$ {
        const constructor: abstract new () => LumaPlayground;
    }
}
export declare class PlaygroundPicture {
    constructor(width: number, height: number, argb: Int32Array);
    get width(): number;
    get height(): number;
    get argb(): Int32Array;
}
export declare namespace PlaygroundPicture {
    /** @deprecated $metadata$ is used for internal purposes, please don't use it in your code, because it can be removed at any moment */
    namespace $metadata$ {
        const constructor: abstract new () => PlaygroundPicture;
    }
}
export declare class PlaygroundLook {
    constructor(key: string, name: string, fromPack: boolean);
    get key(): string;
    get name(): string;
    get fromPack(): boolean;
}
export declare namespace PlaygroundLook {
    /** @deprecated $metadata$ is used for internal purposes, please don't use it in your code, because it can be removed at any moment */
    namespace $metadata$ {
        const constructor: abstract new () => PlaygroundLook;
    }
}
export declare class PlaygroundScene {
    constructor(key: string, name: string);
    get key(): string;
    get name(): string;
}
export declare namespace PlaygroundScene {
    /** @deprecated $metadata$ is used for internal purposes, please don't use it in your code, because it can be removed at any moment */
    namespace $metadata$ {
        const constructor: abstract new () => PlaygroundScene;
    }
}
export declare class PlaygroundLandscape {
    constructor(key: string, name: string);
    get key(): string;
    get name(): string;
}
export declare namespace PlaygroundLandscape {
    /** @deprecated $metadata$ is used for internal purposes, please don't use it in your code, because it can be removed at any moment */
    namespace $metadata$ {
        const constructor: abstract new () => PlaygroundLandscape;
    }
}
export declare class PlaygroundThought {
    constructor(text: string, mood: string, landscape: Nullable<string>);
    get text(): string;
    get mood(): string;
    get landscape(): Nullable<string>;
}
export declare namespace PlaygroundThought {
    /** @deprecated $metadata$ is used for internal purposes, please don't use it in your code, because it can be removed at any moment */
    namespace $metadata$ {
        const constructor: abstract new () => PlaygroundThought;
    }
}
export declare class PlaygroundThing {
    constructor(name: string, title: string, shelf: string, cost: number, sells: number, growMinutes: number, level: number, fromPack: boolean);
    get name(): string;
    get title(): string;
    get shelf(): string;
    get cost(): number;
    get sells(): number;
    get growMinutes(): number;
    get level(): number;
    get fromPack(): boolean;
}
export declare namespace PlaygroundThing {
    /** @deprecated $metadata$ is used for internal purposes, please don't use it in your code, because it can be removed at any moment */
    namespace $metadata$ {
        const constructor: abstract new () => PlaygroundThing;
    }
}
export declare class PlaygroundStatus {
    constructor(coins: number, level: number, stored: number, stockValue: number, size: number, expansionCost: number, tool: string, holding: Nullable<string>, open: boolean, placing: boolean, carrying: boolean, shopRequests: number, minutesSkipped: number);
    get coins(): number;
    get level(): number;
    get stored(): number;
    get stockValue(): number;
    get size(): number;
    get expansionCost(): number;
    get tool(): string;
    get holding(): Nullable<string>;
    get open(): boolean;
    get placing(): boolean;
    get carrying(): boolean;
    get shopRequests(): number;
    get minutesSkipped(): number;
}
export declare namespace PlaygroundStatus {
    /** @deprecated $metadata$ is used for internal purposes, please don't use it in your code, because it can be removed at any moment */
    namespace $metadata$ {
        const constructor: abstract new () => PlaygroundStatus;
    }
}