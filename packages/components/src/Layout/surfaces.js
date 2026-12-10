/**
 * The layout's surfaces as data (final review revision of the Rev 6 MD3 surface supplement, 2026-12-03, §2): which
 * theme color each region of a window paints, by its role, never by its position.
 *
 * - `SurfaceConfig = { navigation, window, oneColumnWindow, list, detail, primary, supporting }` (§2.1), each value a
 *   ColorRef — a `theme.colors` key, or `'elevation.level2'`, a path into `colors.elevation` — or `null` for a pane
 *   with no color of its own, which shows the window it stands on (implicit containment). No other fields: sheets,
 *   selection and nesting are fixed rules (§2.3), not configuration.
 *   - `navigation`: the host's navigation rail, modal rail and navigation bar. Only the navigation host reads it
 *     (`useAdaptiveNavigation`, through `theme.surfaces`); PaneLayout never does, as a screen's layout cannot reach the
 *     host above it (§2.2).
 *   - `window`: the body behind the panes when two or more columns are drawn.
 *   - `oneColumnWindow`: the body when one column is drawn (a single pane, panes stacked, one at a time), and a screen
 *     outside any layout (ScreenWrapper, `usePaneSurfaceColor`).
 *   - `list`, `detail`, `primary`, `supporting`: each pane slot's color beside others.
 * - The presets are values of that shape (§2.4, light; dark deferred); any frozen object of it is valid.
 * - Resolution, most specific first (§2.2; mandate §11): a PaneLayout's `surfaces` prop (a module-level constant, so its
 *   identity is stable) → `theme.surfaces`, the product theme's own (`appTheme.surfaces` is V2, Daxir's) → the generic
 *   fallback, V1 (`surfaceConfigOf`). The theme is the one the reader already holds (`useAppTheme`), so resolving adds
 *   no theme subscription. `useAppTheme` gives the provider's theme when it is a product theme (it carries `spacing`),
 *   else `appTheme`: under a product provider its `surfaces`, under no provider or a plain Paper theme V2 (appTheme's),
 *   and the generic V1 only under a product theme that sets no `surfaces` of its own.
 *
 * This module imports nothing, so the product theme (`Theme/appTheme.js`) can take its preset from here without an
 * import cycle.
 */

// V2's navigation color (owner D-F2, 2026-12-03): Paper's MD3 BottomNavigation.Bar default, one color for the
// navigation bar and rail across window sizes. MD3 deviation: Compose NavigationBarTokens gives ContainerColor =
// SurfaceContainer with ContainerElevation = Level2.
const LEVEL2 = 'elevation.level2';

/** §2.4 role mappings (light). A `navigation` equal to `window` is written as the same role. */
export const SURFACES = Object.freeze({
    // Daxir's (owner, 2026-12-03), the product theme's (`appTheme.surfaces`), not the library's fallback (mandate §11):
    // the window as staging's `background`, under one column as beside two or more (owner, 2026-12-04: no light window
    // under one column); the detail light, as the store's product beside its catalog; the supporting pane its sheet's
    // role, `surfaceContainerLow` (owner D-F1).
    V2: Object.freeze({
        navigation: LEVEL2,
        window: 'background',
        oneColumnWindow: 'background',
        list: null,
        detail: 'surfaceContainerLowest',
        primary: null,
        supporting: 'surfaceContainerLow',
    }),
    // MD3's «most common combination»: one `surface`, the navigation `surfaceContainer` (Compose NavigationBarTokens and
    // NavigationRailTokens ContainerColor). The library's generic fallback (`surfaceConfigOf`): it carries none of V2's
    // Daxir decisions (supplement final revision §2.5: the level-2 navigation, the window by column count, the lighter
    // detail), and its implicit containment needs no role a pane must paint.
    V1: Object.freeze({
        navigation: 'surfaceContainer',
        window: 'surface',
        oneColumnWindow: 'surface',
        list: null,
        detail: null,
        primary: null,
        supporting: null,
    }),
    // V3 and V4: the Android Developers variant (owner D-F6), containers `surfaceContainerLow` on a `surface` window.
    V3: Object.freeze({
        navigation: 'surface',
        window: 'surface',
        oneColumnWindow: 'surface',
        list: 'surfaceContainerLow',
        detail: 'surfaceContainerLow',
        primary: 'surfaceContainerLow',
        supporting: 'surfaceContainerLow',
    }),
    V4: Object.freeze({
        navigation: LEVEL2,
        window: 'surface',
        oneColumnWindow: 'surface',
        list: 'surfaceContainerLow',
        detail: null,
        primary: 'surfaceContainerLow',
        supporting: null,
    }),
    // One `surface` everywhere, the navigation too (Compose's standard rail is `surface`).
    V5: Object.freeze({
        navigation: 'surface',
        window: 'surface',
        oneColumnWindow: 'surface',
        list: null,
        detail: null,
        primary: null,
        supporting: null,
    }),
    // The official list-detail (MD3 codelab §12): the detail `surfaceContainerLow` on a `surface` window.
    OC1: Object.freeze({
        navigation: 'surface',
        window: 'surface',
        oneColumnWindow: 'surface',
        list: null,
        detail: 'surfaceContainerLow',
        primary: null,
        supporting: null,
    }),
    // The official supporting pane (MD3 codelab §10): the supporting pane `surfaceContainerLow` on a `surface` window.
    OC2: Object.freeze({
        navigation: 'surface',
        window: 'surface',
        oneColumnWindow: 'surface',
        list: null,
        detail: null,
        primary: null,
        supporting: 'surfaceContainerLow',
    }),
});

/** The theme color a ColorRef names (`elevation.level2` is a path into `colors.elevation`); null for null. */
export const surfaceColor = (theme, ref) => {
    if (ref === null || ref === undefined) return null;
    if (ref.startsWith('elevation.')) return theme.colors.elevation[ref.slice('elevation.'.length)];
    return theme.colors[ref];
};

/**
 * The SurfaceConfig in force: the given one (a PaneLayout's `surfaces`), else the theme's (`theme.surfaces`), else the
 * generic V1. Pure: the reader passes the theme it already holds (`useAppTheme`), as `paneMetrics(theme)` takes it.
 *
 * @param {object} theme the theme in use (`useAppTheme`)
 * @param {object} [surfaces] a SurfaceConfig
 * @returns {object} a SurfaceConfig, the same object while its source stays the same
 */
export const surfaceConfigOf = (theme, surfaces) => surfaces ?? theme.surfaces ?? SURFACES.V1;
