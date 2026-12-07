import { createContext, useContext } from 'react';

/**
 * @typedef {object} PaneContextValue
 * @property {?string} role the PANE this subtree renders (null outside a PaneLayout)
 * @property {boolean} inSheet the pane is shown inside a sheet (L3's side sheet, L2B's compact bottom sheet): it draws
 *     no surface of its own, the sheet's container shows
 * @property {boolean} single a list-detail (L3, L2A) collapsed to one pane at a time, list ⇄ detail (a compact or
 *     medium window, or a layout too narrow for both): the detail gets its way back (`onBack`). Not «one pane drawn»:
 *     L1 and a compact L2B draw one pane and report false, as they never swap one pane for another; a pane that is the
 *     whole screen is `fullBleed`
 * @property {boolean} fullBleed the pane is the whole screen (the only pane a `flush` layout draws, or one of
 *     `supportingBelow`'s one scroll): it draws no surface of its own
 * @property {boolean} visible this pane is drawn (false: kept mounted while another one shows, `keepMounted`)
 * @property {?(() => void)} onBack back to the list (single-pane windows, detail pane only)
 * @property {?(() => void)} onShowSupporting opens L3's collapsed supporting pane (detail pane only)
 * @property {?(() => void)} onCloseSheet closes the modal side sheet this pane lives in
 * @property {?string} supportingMode a SUPPORTING_MODE
 * @property {boolean} inLayoutScroll the layout scrolls this pane with the others (L2B's supporting pane below the
 *     primary one, `supportingBelow`): its content keeps its own height and does not scroll on its own (React Native: a
 *     list inside a scroll view of the same direction gets `scrollEnabled={false}`)
 * @property {?React.ReactNode} footer the layout's `supportingFooter`, for the supporting pane's `Pane` to draw at its
 *     bottom (beside the primary pane, or in a sheet); null where the layout pins it itself (below the primary pane)
 * @property {?string} paneSurface the ColorRef this pane paints (`surfaces.js`; PaneLayout's rule, final review
 *     revision §2.3: its slot's role in the SurfaceConfig, beside two or more columns only), null when it has no color
 *     of its own and shows the window
 * @property {?string} windowSurface the ColorRef of the window the panes stand on (the SurfaceConfig's
 *     `oneColumnWindow` or `window`), null in a layout nested in another's pane, which paints no window, and outside
 *     any layout, where the readers take the theme's `oneColumnWindow` (`usePaneSurfaceColor`, ScreenWrapper)
 */

/**
 * V2's light color (owner, 2026-12-03): its `oneColumnWindow` and `detail`, kept for the app's readers (published).
 *
 * @deprecated read the theme's SurfaceConfig instead (`appTheme.surfaces.oneColumnWindow`; supplement final revision
 *     §2.6, CH-59); removed with Rev 6 CH-53 once the app reads it. The layout reads the SurfaceConfig, not this.
 */
export const LIGHT_SURFACE = 'surfaceContainerLowest';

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
    inLayoutScroll: false,
    footer: null,
    // A painted pane outside a layout is `surface`. There is no layout window here: outside a layout a screen is one
    // column, and its readers (ScreenWrapper, `Pane`, `usePaneSurfaceColor`) take the theme's `oneColumnWindow`.
    paneSurface: 'surface',
    windowSurface: null,
});

export const PaneContext = createContext(NO_PANE);

/** What the enclosing PaneLayout expects of this pane (PaneHeader reads it to add back/toggle/close). */
export const usePaneContext = () => useContext(PaneContext);
