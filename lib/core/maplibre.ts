/**
 * The maplibre-gl module to use with CloudTAK's map.
 *
 * CloudTAK newer than 14.6.1 shares its own maplibre-gl with runtime plugin bundles through
 * `globalThis.__CLOUDTAK__['maplibre-gl']` (dfpc-coe/CloudTAK#2104). Using that copy matters
 * for anything with module-level state, such as `addProtocol`: a protocol registered on the
 * bundle's own copy is never seen by the host map. Older CloudTAK does not share it, so fall
 * back to the copy bundled with the plugin (fine for Popup, not for protocols).
 */
export type MaplibreModule = {
    addProtocol?: (name: string, handler: (...args: never[]) => unknown) => void;
    removeProtocol?: (name: string) => void;
    Popup?: new (opts: object) => unknown;
};

type MaybeDefault = MaplibreModule & { default?: MaplibreModule };

function normalize(ml: MaybeDefault | undefined): MaplibreModule | null {
    if (!ml) return null;
    return {
        addProtocol: ml.addProtocol ?? ml.default?.addProtocol,
        removeProtocol: ml.removeProtocol ?? ml.default?.removeProtocol,
        Popup: ml.Popup ?? ml.default?.Popup,
    };
}

/** CloudTAK's own maplibre-gl, when the host shares it with plugin bundles. */
export function hostMaplibre(): MaplibreModule | null {
    const host = (globalThis as { __CLOUDTAK__?: Record<string, unknown> }).__CLOUDTAK__;
    return normalize(host?.['maplibre-gl'] as MaybeDefault | undefined);
}

/** True when the host map shares its maplibre module (protocols registered here reach the host map). */
export function sharesHostMaplibre(): boolean {
    return Boolean(hostMaplibre()?.addProtocol);
}

/** Host maplibre-gl when shared, else the copy bundled with the plugin. */
export async function maplibre(): Promise<MaplibreModule | null> {
    const host = hostMaplibre();
    if (host?.addProtocol || host?.Popup) return host;
    try {
        return normalize(await import('maplibre-gl') as unknown as MaybeDefault);
    } catch {
        return null;
    }
}
