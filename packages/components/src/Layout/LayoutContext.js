import { createContext, useContext } from 'react';

import { useAppTheme } from '../Theme/appTheme';
import { paneMetrics } from './metrics';
import { useWindowSizeClass } from './useWindowSizeClass';

/**
 * The width a subtree may lay itself out in, given top-down from the window as Compose's adaptive scaffolds give their
 * panes their constraints (material3-adaptive: the window's adaptive info decides the panes, never a measurement of
 * them), so a layout is right from its first frame (dp):
 * - `width`: the room beside a host's navigation rail (`AdaptiveNavigationContent`), a pane's own width (`PaneLayout`,
 *   `Panes`) or the room inside the nearest `Body`'s margins; `null` outside any (then the window's width stands in);
 * - `inBody`: a `Body` holds this subtree, so a nested `Body` adds no margins and takes this width;
 * - `inPane`: a `PaneLayout` pane inside the window's margins holds this subtree, so the window's margin is taken and
 *   its content takes the pane's own inset (`useSideInset`);
 * - `paneSlot`: the subtree is one of `Panes`' children (a `Pane` there grows into its slot, never `flex: 1`).
 *
 * Internal until the console round (not exported from `Layout/index.js`).
 */
export const NO_LAYOUT = Object.freeze({ width: null, inBody: false, inPane: false, paneSlot: false });

export const LayoutContext = createContext(NO_LAYOUT);

export const useLayoutContext = () => useContext(LayoutContext);

/**
 * The side inset the outermost content container here adds (`Body`, `ScreenWrapper.Container`), one rule for the
 * whole system so the window's margin has one owner (owner, 2026-12-02, spacing audit §7):
 * - inside a `Body`: 0, the body has it;
 * - inside a `PaneLayout` pane within the window's margins: the pane's own inset (`paneMetrics.paneInset`, 16), the
 *   layout has the window's margin;
 * - anywhere else: the window's margin, MD3's 16 on a compact window and 24 from medium up (`paneMetrics.margin`).
 *
 * @returns {number} dp
 */
export const useSideInset = () => {
    const { inBody, inPane } = useLayoutContext();
    const theme = useAppTheme();
    const { sizeClass } = useWindowSizeClass();
    if (inBody) return 0;
    const metrics = paneMetrics(theme, sizeClass);
    return inPane ? metrics.paneInset : metrics.margin;
};

/**
 * The width this subtree may use: the one its parents gave it, else the window's, read before the paint as
 * `useWindowSizeClass` reads it.
 *
 * @returns {number}
 */
export const useAvailableWidth = () => {
    const { width } = useLayoutContext();
    const window = useWindowSizeClass();
    return width ?? window.width;
};
