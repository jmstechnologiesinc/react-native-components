import { LAYOUT, PANE, SIZE_CLASS, SUPPORTING_MODE, SUPPORTING_PLACEMENT, isExpandedOrWider } from './metrics';

/**
 * @typedef {object} PaneArrangement
 * @property {string[]} panes the panes laid out, leading to trailing (top to bottom when `stacked`)
 * @property {boolean} single one pane at a time (list ⇄ detail, with a back arrow)
 * @property {string} supporting a SUPPORTING_MODE
 * @property {boolean} stacked the panes stand one below the other, each the window's whole width
 */

/**
 * The MD3 collapse table, as data. Compact windows (<600) collapse like medium ones, except L2B, whose supporting pane
 * MD3 places below the focus pane on both (m3.material.io canonical supporting pane: «below» on compact and medium,
 * «leading or trailing» from expanded; a bottom sheet on compact keeps the focus on the primary pane).
 *
 * | Layout | XL | Large / Expanded | Medium | Compact |
 * |---|---|---|---|---|
 * | L3  | list · detail · supporting | list · detail, supporting → SideSheet | list ⇄ detail, supporting → SideSheet | as medium |
 * | L2A | list · detail | list · detail | list ⇄ detail | as medium |
 * | L2B | primary · supporting | primary · supporting | primary above supporting | primary, supporting → bottom sheet |
 * | L1  | primary | primary | primary | primary |
 *
 * Beside the primary pane, L2B's supporting pane stands on `supportingPlacement`'s side (trailing by default).
 * `supportingBelow` puts it below the primary pane on compact windows too, as on medium ones, in place of the bottom
 * sheet: m3's rule for both («The supporting pane should appear below the focus pane»; the sheet «can be useful»).
 *
 * @param {string} layout a LAYOUT
 * @param {string} sizeClass a SIZE_CLASS
 * @param {string} [activePane] the pane shown when only one fits (list | detail); list by default
 * @param {{supportingPlacement?: string, supportingBelow?: boolean}} [options] `supportingPlacement` a
 *     SUPPORTING_PLACEMENT
 * @returns {PaneArrangement}
 */
export const paneArrangement = (layout, sizeClass, activePane = PANE.LIST, options = {}) => {
    const wide = isExpandedOrWider(sizeClass);
    const single = [activePane === PANE.DETAIL ? PANE.DETAIL : PANE.LIST];
    const { supportingPlacement = SUPPORTING_PLACEMENT.TRAILING, supportingBelow = false } = options;

    switch (layout) {
        case LAYOUT.L3:
            if (sizeClass === SIZE_CLASS.EXTRA_LARGE) {
                return {
                    panes: [PANE.LIST, PANE.DETAIL, PANE.SUPPORTING],
                    single: false,
                    supporting: SUPPORTING_MODE.INLINE,
                    stacked: false,
                };
            }
            return wide
                ? {
                      panes: [PANE.LIST, PANE.DETAIL],
                      single: false,
                      supporting: SUPPORTING_MODE.SIDE_SHEET,
                      stacked: false,
                  }
                : { panes: single, single: true, supporting: SUPPORTING_MODE.SIDE_SHEET, stacked: false };
        case LAYOUT.L2A:
            return wide
                ? { panes: [PANE.LIST, PANE.DETAIL], single: false, supporting: SUPPORTING_MODE.NONE, stacked: false }
                : { panes: single, single: true, supporting: SUPPORTING_MODE.NONE, stacked: false };
        case LAYOUT.L1:
            return { panes: [PANE.PRIMARY], single: false, supporting: SUPPORTING_MODE.NONE, stacked: false };
        case LAYOUT.L2B:
            if (wide) {
                return {
                    panes:
                        supportingPlacement === SUPPORTING_PLACEMENT.LEADING
                            ? [PANE.SUPPORTING, PANE.PRIMARY]
                            : [PANE.PRIMARY, PANE.SUPPORTING],
                    single: false,
                    supporting: SUPPORTING_MODE.INLINE,
                    stacked: false,
                };
            }
            return sizeClass === SIZE_CLASS.COMPACT && !supportingBelow
                ? { panes: [PANE.PRIMARY], single: false, supporting: SUPPORTING_MODE.BOTTOM_SHEET, stacked: false }
                : {
                      panes: [PANE.PRIMARY, PANE.SUPPORTING],
                      single: false,
                      supporting: SUPPORTING_MODE.BELOW,
                      stacked: true,
                  };
        default:
            throw new Error(`Unknown pane layout ${layout}`);
    }
};

const FIXED_WIDTH_PANES = new Set([PANE.LIST, PANE.SUPPORTING]);
const FIXED_DETAIL = new Set([PANE.DETAIL]);

/**
 * The panes of `layout` that stand at MD3's fixed width (`metrics.fixedPane`) beside a flexible one: the list and the
 * supporting pane. An L2A whose `fixedPane` is the detail fixes the detail instead and lets the list flex (m3
 * scaffold/panes: «The fixed-and-flexible panes can appear in whichever order is best for the content»), as a store's
 * catalog beside the product it opened. Only the widths change: the list still leads and still is the one pane of a
 * collapsed list-detail.
 *
 * @param {string} layout a LAYOUT
 * @param {{fixedPane?: string}} [options] `fixedPane` L2A's fixed pane, PANE.LIST (default) or PANE.DETAIL
 * @returns {Set<string>}
 */
export const fixedPanesOf = (layout, { fixedPane = PANE.LIST } = {}) =>
    layout === LAYOUT.L2A && fixedPane === PANE.DETAIL ? FIXED_DETAIL : FIXED_WIDTH_PANES;

/** The classes a wide arrangement falls back through, widest first (compact collapses like medium). */
const FALLBACK_CLASSES = Object.freeze([
    SIZE_CLASS.EXTRA_LARGE,
    SIZE_CLASS.LARGE,
    SIZE_CLASS.EXPANDED,
    SIZE_CLASS.MEDIUM,
]);

/**
 * @typedef {object} PaneSize
 * @property {boolean} [fixed] the pane is MD3's fixed pane (`metrics.fixedPane`)
 * @property {number} [weight] a flexible pane's share of the room the flexible panes share (1 by default)
 */

const weightOf = (pane) => (pane.fixed ? 0 : pane.weight ?? 1);

/**
 * The width of each of `panes` side by side in `width` (their own room, inside the window's margins and side insets,
 * or a `Body`'s or a pane's width): the fixed ones `fixedPane`, the flexible ones their weight's share of what the
 * spacers and the fixed ones leave (never below 0). The one row rule of the system: what `PaneLayout` tells its panes,
 * what `Panes` splits and what the fit checks (`fitsWeights`, `fitsWidth`) read, so the width a pane is told is the
 * width its row draws it at (F-03, F-18).
 *
 * @param {number} width
 * @param {PaneSize[]} panes
 * @param {ReturnType<import('./metrics').paneMetrics>} metrics
 * @returns {number[]}
 */
export const rowWidths = (width, panes, metrics) => {
    const fixed = panes.filter((pane) => pane.fixed).length;
    const room = width - (panes.length - 1) * metrics.spacer - fixed * metrics.fixedPane;
    const total = panes.reduce((sum, pane) => sum + weightOf(pane), 0);
    return panes.map((pane) => (pane.fixed ? metrics.fixedPane : Math.max(0, (room * weightOf(pane)) / total)));
};

/**
 * Whether `panes` fit side by side in `width` (their own room, as `rowWidths`'): every flexible pane at least a fixed
 * pane wide (`rowWidths`), RNC's policy (MD3 makes the flexible pane the wider one). One pane, or no flexible pane,
 * always fits.
 *
 * @param {number} width
 * @param {PaneSize[]} panes
 * @param {ReturnType<import('./metrics').paneMetrics>} metrics
 * @returns {boolean}
 */
export const fitsWeights = (width, panes, metrics) =>
    panes.length < 2 ||
    rowWidths(width, panes, metrics).every((paneWidth, index) => panes[index].fixed || paneWidth >= metrics.fixedPane);

/**
 * Whether an arrangement fits `width`, the room its panes share (inside the layout's margins and side insets, as
 * `PaneLayout` lays them out): `fitsWeights` with the layout's fixed panes, the others weight 1. One pane, and panes
 * stacked (each the whole width), always fit.
 *
 * @param {PaneArrangement} arrangement
 * @param {number} width
 * @param {ReturnType<import('./metrics').paneMetrics>} metrics
 * @param {Set<string>} [fixedPanes] the layout's fixed panes (`fixedPanesOf`), the list and the supporting pane by
 *     default
 * @returns {boolean}
 */
export const fitsWidth = (arrangement, width, metrics, fixedPanes = FIXED_WIDTH_PANES) =>
    arrangement.single ||
    arrangement.stacked ||
    fitsWeights(
        width,
        arrangement.panes.map((pane) => ({ fixed: fixedPanes.has(pane) })),
        metrics
    );

/**
 * How `panes` stand in `width` (their own room): side by side when the window is expanded or wider (`wideWindow`;
 * MD3 shows one pane on compact and medium windows, as `paneArrangement`) and they fit (`fitsWeights`), each at its
 * width (fixed ones `fixedPane`, flexible ones their weight's share of the room); else stacked in the same order, each
 * the whole `width`.
 *
 * @param {number} width
 * @param {PaneSize[]} panes
 * @param {ReturnType<import('./metrics').paneMetrics>} metrics
 * @param {boolean} wideWindow
 * @returns {{sideBySide: boolean, widths: number[]}}
 */
export const paneSplit = (width, panes, metrics, wideWindow) => {
    const sideBySide = wideWindow && panes.length > 1 && fitsWeights(width, panes, metrics);
    return { sideBySide, widths: sideBySide ? rowWidths(width, panes, metrics) : panes.map(() => width) };
};

/**
 * The arrangement of `sizeClass` if it fits `width`, else that of the next narrower class that does. The class alone
 * is not enough: a host's own chrome (the navigation rail) sits beside the layout, a phone on its side clears its
 * safe-area insets, and the theme's token scale widens the fixed panes, so at 840px two panes could leave the flexible
 * one narrower than the list.
 *
 * @param {string} layout a LAYOUT
 * @param {string} sizeClass the SIZE_CLASS the layout starts from
 * @param {string} [activePane]
 * @param {number} width the room the panes share: the layout's own width less its margins and side insets (the
 *     `inner` width `PaneLayout` lays its panes out in)
 * @param {ReturnType<import('./metrics').paneMetrics>} metrics
 * @param {{supportingPlacement?: string, supportingBelow?: boolean, fixedPane?: string}} [options] as
 *     `paneArrangement`'s, and `fixedPane` as
 *     `fixedPanesOf`'s
 * @returns {PaneArrangement}
 */
export const fittingArrangement = (layout, sizeClass, activePane, width, metrics, options) => {
    const start = FALLBACK_CLASSES.indexOf(sizeClass);
    if (start < 0) return paneArrangement(layout, sizeClass, activePane, options);
    const candidates = FALLBACK_CLASSES.slice(start);
    const fixedPanes = fixedPanesOf(layout, options);
    const fitting = candidates
        .map((candidate) => paneArrangement(layout, candidate, activePane, options))
        .find((arrangement) => fitsWidth(arrangement, width, metrics, fixedPanes));
    return fitting ?? paneArrangement(layout, SIZE_CLASS.MEDIUM, activePane, options);
};

export default paneArrangement;
