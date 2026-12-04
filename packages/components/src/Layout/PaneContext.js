import { createContext, useContext } from 'react';

/**
 * @typedef {object} PaneContextValue
 * @property {?string} role the PANE this subtree renders (null outside a PaneLayout)
 * @property {boolean} inSheet the pane is shown inside a sheet (L3's side sheet, L2B's compact bottom sheet): it draws
 *     no surface of its own, the sheet's container shows
 * @property {boolean} single the window shows one pane (compact/medium, or too narrow for two)
 * @property {boolean} fullBleed the pane is the whole screen (the only pane a `flush` layout draws): it draws no
 *     surface of its own
 * @property {boolean} visible this pane is drawn (false: kept mounted while another one shows, `keepMounted`)
 * @property {?(() => void)} onBack back to the list (single-pane windows, detail pane only)
 * @property {?(() => void)} onShowSupporting opens L3's collapsed supporting pane (detail pane only)
 * @property {?(() => void)} onCloseSheet closes the modal side sheet this pane lives in
 * @property {?string} supportingMode a SUPPORTING_MODE
 * @property {?string} paneSurface the ColorRef this pane paints (`surfaces.js`; PaneLayout's rule, final review
 *     revision §2.3: its slot's role in the SurfaceConfig, beside two or more columns only), null when it has no color
 *     of its own and shows the window
 * @property {?string} windowSurface the ColorRef of the window the panes stand on (the SurfaceConfig's
 *     `oneColumnWindow` or `window`), null in a layout nested in another's pane, which paints no window
 */

// V2's two colors of a window and its panes (owner, 2026-12-03), kept for the app's readers: light, the store's product
// view's (V2's `oneColumnWindow` and `detail`); the theme's default background (V2's `window`). PaneLayout reads the
// SurfaceConfig (`surfaces.js`), not these.
export const LIGHT_SURFACE = 'surfaceContainerLowest';
export const DEFAULT_SURFACE = 'background';

/** @type {PaneContextValue} */
export const NO_PANE = Object.freeze({
    role: null,
    inSheet: false,
    single: false,
    fullBleed: false,
    visible: true,
    onBack: null,
    onShowSupporting: null,
    onCloseSheet: null,
    supportingMode: null,
    // Outside a layout a screen is one column: light. A painted pane there is `surface`. The readers outside a layout
    // (ScreenWrapper, `usePaneSurfaceColor`) take the SurfaceConfig's `oneColumnWindow` instead of `windowSurface`.
    paneSurface: 'surface',
    windowSurface: LIGHT_SURFACE,
});

export const PaneContext = createContext(NO_PANE);

/** What the enclosing PaneLayout expects of this pane (PaneHeader reads it to add back/toggle/close). */
export const usePaneContext = () => useContext(PaneContext);
