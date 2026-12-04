/**
 * The maplibre-gl module to use with CloudTAK's map.
 *
 * CloudTAK 14.7.0+ shares its own maplibre-gl with runtime plugin bundles through
 * `globalThis.__CLOUDTAK__['maplibre-gl']` (dfpc-coe/CloudTAK#2104), and the bundle build maps
 * `import('maplibre-gl')` to it (vite.bundle.config.ts). Using the host's copy matters for
 * module-level state such as `addProtocol`: a protocol registered on another copy is never seen
 * by the host map. The compiled (install.sh) build imports CloudTAK's maplibre directly.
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
