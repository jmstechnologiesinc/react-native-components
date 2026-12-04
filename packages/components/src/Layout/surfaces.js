/**
 * The layout's surfaces as data (final review revision of the Rev 6 MD3 surface supplement, 2026-12-03, §2): which
 * theme color each region of a window paints, by its role, never by its position.
 *
 * - `SurfaceConfig = { navigation, window, oneColumnWindow, list, detail, primary, supporting }` (§2.1), each value a
 *   ColorRef — a `theme.colors` key, or `'elevation.level2'`, a path into `colors.elevation` — or `null` for a pane
 *   with no color of its own, which shows the window it stands on (implicit containment). No other fields: sheets,
 *   selection and nesting are fixed rules (§2.3), not configuration.
 *   - `navigation`: the host's rail, modal rail and bar. Only the navigation host reads it (`useAdaptiveNavigation`,
 *     through `theme.surfaces`); PaneLayout never does, as a screen's layout cannot reach the host above it (§2.2).
 *   - `window`: the body behind the panes when two or more columns are drawn.
 *   - `oneColumnWindow`: the body when one column is drawn (a single pane, panes stacked, one at a time), and a screen
 *     outside any layout (ScreenWrapper, `usePaneSurfaceColor`).
 *   - `list`, `detail`, `primary`, `supporting`: each pane slot's color beside others.
 * - The presets are values of that shape (§2.4, light; dark deferred); any frozen object of it is valid.
 * - Resolution, most specific first (§2.2): a PaneLayout's `surfaces` prop (a module-level constant, so its identity
 *   is stable) → `theme.surfaces` from the nearest Paper provider (`useAppTheme`) → V2.
 */
import { useAppTheme } from '../Theme/appTheme';

// The navigation's color (owner D-F2, 2026-12-03): Paper's MD3 BottomNavigation.Bar default, one color for bar and
// rail across window sizes. MD3 deviation: Compose NavigationBarTokens gives ContainerColor = SurfaceContainer with
// ContainerElevation = Level2.
const LEVEL2 = 'elevation.level2';

/** §2.4 role mappings (light). A `navigation` equal to `window` is written as the same role. */
export const SURFACES = Object.freeze({
    // The default (owner, 2026-12-03): the window as staging's `background` beside two or more columns, light
    // (`surfaceContainerLowest`) under one; the detail light, as the store's product beside its catalog; the supporting
    // pane its sheet's role, `surfaceContainerLow` (owner D-F1).
    V2: Object.freeze({
        navigation: LEVEL2,
        window: 'background',
        oneColumnWindow: 'surfaceContainerLowest',
        list: null,
        detail: 'surfaceContainerLowest',
        primary: null,
        supporting: 'surfaceContainerLow',
    }),
    // MD3's «most common combination»: one `surface`, the navigation `surfaceContainer`.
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

/** The SurfaceConfig in force: the given one (a PaneLayout's `surfaces`), else the theme's, else V2. */
export const useSurfaceConfig = (surfaces) => {
    const theme = useAppTheme();
    return surfaces ?? theme.surfaces ?? SURFACES.V2;
};
