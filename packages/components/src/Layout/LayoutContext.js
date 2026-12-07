import { createContext, useContext, useMemo } from 'react';

import { useAppTheme } from '../Theme/appTheme';
import { paneMetrics } from './metrics';
import { useWindowSnapshot } from './useWindowSize';
import { useSizeClass } from './useWindowSizeClass';

/**
 * The width a subtree may lay itself out in, given top-down from the window as Compose's adaptive scaffolds give their
 * panes their constraints (material3-adaptive: the window's adaptive info decides the panes, never a measurement of
 * them), so a layout is right from its first frame (dp):
 * - `width`: the room beside a host's navigation rail (`AdaptiveNavigationContent`), a pane's own width (`PaneLayout`,
 *   `Panes`) or the room inside the nearest `Body`'s margins; `null` outside any (then the window's width stands in);
 * - `inBody`: a `Body` holds this subtree, so a nested `Body` adds no margins and takes this width;
 * - `inPane`: a `PaneLayout` pane inside the window's margins, or one of its sheets, holds this subtree, so the
 *   window's margin is taken and its content takes the pane's own inset (`useSideInset`); a `PaneLayout` here is
 *   nested and takes that inset as its own margin;
 * - `unpaintedPane`: that pane draws no surface of its own (`Pane`: no color from the layout, not in a sheet), so no
 *   edge of it shows and its content lines up with the window's margin, with no inset of its own (owner, 2026-12-04);
 *   a `PaneLayout` pane starts false, its `Pane` decides;
 * - `paneSlot`: the subtree is one of `Panes`' children (a `Pane` there grows into its slot, never `flex: 1`).
 *
 * Internal until the console round (not exported from `Layout/index.js`).
 */
export const NO_LAYOUT = Object.freeze({
    width: null,
    inBody: false,
    inPane: false,
    unpaintedPane: false,
    paneSlot: false,
});

export const LayoutContext = createContext(NO_LAYOUT);

export const useLayoutContext = () => useContext(LayoutContext);

/**
 * The `LayoutContext` value a provider gives its subtree: its `parent`'s with `overrides`, every field set, frozen, and
 * the same object while its fields stay the same, so a consumer re-renders only when one changes (react.dev
 * `useContext`: a provider's value is compared by `Object.is`). One constructor for every provider of the layout, so
 * none drops a field (`inPane`) or passes one on that is only its own children's (`paneSlot`, false unless given).
 *
 * @param {{width: ?number, inBody: boolean, inPane: boolean, unpaintedPane: boolean}} parent the value the provider
 *     stands in
 * @param {{width?: ?number, inBody?: boolean, inPane?: boolean, unpaintedPane?: boolean, paneSlot?: boolean}}
 *     [overrides]
 * @returns {{width: ?number, inBody: boolean, inPane: boolean, unpaintedPane: boolean, paneSlot: boolean}}
 */
export const useLayoutValue = (
    parent,
    {
        width = parent.width,
        inBody = parent.inBody,
        inPane = parent.inPane,
        unpaintedPane = parent.unpaintedPane,
        paneSlot = false,
    } = {}
) =>
    useMemo(
        () => Object.freeze({ width, inBody, inPane, unpaintedPane, paneSlot }),
        [width, inBody, inPane, unpaintedPane, paneSlot]
    );

/**
 * The side inset the outermost content container in `layout` (a LayoutContext value) adds, one rule for the whole
 * system so the window's margin has one owner (owner, 2026-12-02, spacing audit §7):
 * - inside a `Body`: 0, the body has it;
 * - inside a `PaneLayout` pane within the window's margins that has a color of its own, or one of its sheets: the
 *   pane's own inset (`paneMetrics.paneInset`, 16; MD3 list-detail codelab: «Add 16 dp padding to the pane», a pane
 *   with a container color), the layout has the window's margin;
 * - inside such a pane with no color of its own (`unpaintedPane`): 0, its edge does not show, so its content lines up
 *   with the window's margin the layout has (owner, 2026-12-04);
 * - anywhere else: the window's margin, MD3's 16 on a compact window and 24 from medium up (`paneMetrics.margin`).
 *
 * The pure rule, for a reader that already holds `metrics` (`PaneLayout`'s margin); content reads `useSideInset`.
 *
 * @param {{inBody: boolean, inPane: boolean, unpaintedPane?: boolean}} layout
 * @param {ReturnType<typeof paneMetrics>} metrics
 * @returns {number} dp
 */
export const sideInsetOf = ({ inBody, inPane, unpaintedPane }, metrics) => {
    if (inBody) return 0;
    if (!inPane) return metrics.margin;
    return unpaintedPane ? 0 : metrics.paneInset;
};

/**
 * The side inset the outermost content container here adds (`Body`, `ScreenWrapper.Container`, a list's items):
 * `sideInsetOf` for this subtree and the window's size class.
 *
 * Of the window it reads only the size class (`useSizeClass`): no height step and no resize within the class renders
 * it through the window. It also reads the `LayoutContext` above it, so it renders whenever that value changes, a
 * width step included: under a provider whose width follows the window (`AdaptiveNavigationContent`, a flexible
 * `PaneLayout` pane) that is every resize, within the class too (react.dev `useContext`; Rev 6 AC2, open).
 *
 * @returns {number} dp
 */
export const useSideInset = () => {
    const layout = useLayoutContext();
    const theme = useAppTheme();
    const sizeClass = useSizeClass();
    return sideInsetOf(layout, paneMetrics(theme, sizeClass));
};

/**
 * The width this subtree may use: the one its parents gave it, else the window's, read before the paint as the window
 * store is. A subtree given a width renders on none of the window's changes; one that falls back to the window's
 * renders on a change of its width only, never of its height (`useWindowSnapshot`).
 *
 * @returns {number}
 */
export const useAvailableWidth = () => {
    const { width } = useLayoutContext();
    return useWindowSnapshot((window) => width ?? window.width);
};
