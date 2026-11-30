import { LAYOUT, PANE, SIZE_CLASS, SUPPORTING_MODE, isExpandedOrWider } from './metrics';

/**
 * @typedef {object} PaneArrangement
 * @property {string[]} panes the panes laid out side by side, leading to trailing
 * @property {boolean} single one pane at a time (list ⇄ detail, with a back arrow)
 * @property {string} supporting a SUPPORTING_MODE
 */

/**
 * The MD3 collapse table, as data. Compact windows (<600) collapse like medium ones.
 *
 * | Layout | XL | Large / Expanded | Medium / Compact |
 * |---|---|---|---|
 * | L3  | list · detail · supporting | list · detail, supporting → SideSheet | list ⇄ detail, supporting → SideSheet |
 * | L2A | list · detail | list · detail | list ⇄ detail |
 * | L2B | primary · supporting | primary · supporting | primary, supporting → BottomSheet |
 * | L1  | primary | primary | primary |
 *
 * @param {string} layout a LAYOUT
 * @param {string} sizeClass a SIZE_CLASS
 * @param {string} [activePane] the pane shown when only one fits (list | detail); list by default
 * @returns {PaneArrangement}
 */
export const paneArrangement = (layout, sizeClass, activePane = PANE.LIST) => {
    const wide = isExpandedOrWider(sizeClass);
    const single = [activePane === PANE.DETAIL ? PANE.DETAIL : PANE.LIST];

    switch (layout) {
        case LAYOUT.L3:
            if (sizeClass === SIZE_CLASS.EXTRA_LARGE) {
                return {
                    panes: [PANE.LIST, PANE.DETAIL, PANE.SUPPORTING],
                    single: false,
                    supporting: SUPPORTING_MODE.INLINE,
                };
            }
            return wide
                ? { panes: [PANE.LIST, PANE.DETAIL], single: false, supporting: SUPPORTING_MODE.SIDE_SHEET }
                : { panes: single, single: true, supporting: SUPPORTING_MODE.SIDE_SHEET };
        case LAYOUT.L2A:
            return wide
                ? { panes: [PANE.LIST, PANE.DETAIL], single: false, supporting: SUPPORTING_MODE.NONE }
                : { panes: single, single: true, supporting: SUPPORTING_MODE.NONE };
        case LAYOUT.L1:
            return { panes: [PANE.PRIMARY], single: false, supporting: SUPPORTING_MODE.NONE };
        case LAYOUT.L2B:
            return wide
                ? { panes: [PANE.PRIMARY, PANE.SUPPORTING], single: false, supporting: SUPPORTING_MODE.INLINE }
                : { panes: [PANE.PRIMARY], single: false, supporting: SUPPORTING_MODE.BOTTOM_SHEET };
        default:
            throw new Error(`Unknown pane layout ${layout}`);
    }
};

const FIXED_WIDTH_PANES = new Set([PANE.LIST, PANE.SUPPORTING]);

/** The classes a wide arrangement falls back through, widest first (compact collapses like medium). */
const FALLBACK_CLASSES = Object.freeze([
    SIZE_CLASS.EXTRA_LARGE,
    SIZE_CLASS.LARGE,
    SIZE_CLASS.EXPANDED,
    SIZE_CLASS.MEDIUM,
]);

/**
 * The room the flexible panes of a row share: `width` (the panes' own, inside any margin) less the spacers between
 * `count` panes and the `fixed` ones at `fixedPane`. The core of every pane rule here (`fitsWidth`, `fitsWeights`).
 *
 * @param {number} width
 * @param {number} count
 * @param {number} fixed
 * @param {ReturnType<import('./metrics').paneMetrics>} metrics
 * @returns {number}
 */
const flexibleRoom = (width, count, fixed, metrics) => width - (count - 1) * metrics.spacer - fixed * metrics.fixedPane;

/**
 * Whether an arrangement fits `width` (the layout's own width, its padding included): every flexible pane at
 * least as wide as a fixed one (MD3: the flexible pane is the wider one). One pane always fits.
 *
 * @param {PaneArrangement} arrangement
 * @param {number} width
 * @param {ReturnType<import('./metrics').paneMetrics>} metrics
 * @returns {boolean}
 */
export const fitsWidth = (arrangement, width, metrics) => {
    const { panes } = arrangement;
    if (arrangement.single || panes.length < 2) return true;
    const fixed = panes.filter((pane) => FIXED_WIDTH_PANES.has(pane)).length;
    if (fixed === panes.length) return true;
    return (
        flexibleRoom(width - 2 * metrics.margin, panes.length, fixed, metrics) / (panes.length - fixed) >=
        metrics.fixedPane
    );
};

/**
 * @typedef {object} PaneSize
 * @property {boolean} [fixed] the pane is MD3's fixed pane (`metrics.fixedPane`)
 * @property {number} [weight] a flexible pane's share of the room the flexible panes share (1 by default)
 */

const weightOf = (pane) => (pane.fixed ? 0 : pane.weight ?? 1);

/**
 * Whether `panes` fit side by side in `width` (their own room, inside the margins: `Body`'s available width or a
 * pane's): the fixed ones at `fixedPane`, the rest sharing what is left after the spacers by weight, every flexible
 * pane at least a fixed pane wide. The same rule as `fitsWidth` (equal panes are weight 1); it is RNC's policy
 * (MD3 makes the flexible pane the wider one). One pane, or no flexible pane, always fits.
 *
 * @param {number} width
 * @param {PaneSize[]} panes
 * @param {ReturnType<import('./metrics').paneMetrics>} metrics
 * @returns {boolean}
 */
export const fitsWeights = (width, panes, metrics) => {
    if (panes.length < 2) return true;
    const fixed = panes.filter((pane) => pane.fixed).length;
    if (fixed === panes.length) return true;
    const room = flexibleRoom(width, panes.length, fixed, metrics);
    const total = panes.reduce((sum, pane) => sum + weightOf(pane), 0);
    const narrowest = Math.min(...panes.filter((pane) => !pane.fixed).map(weightOf));
    return (room * narrowest) / total >= metrics.fixedPane;
};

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
    if (!sideBySide) return { sideBySide, widths: panes.map(() => width) };
    const fixed = panes.filter((pane) => pane.fixed).length;
    const room = flexibleRoom(width, panes.length, fixed, metrics);
    const total = panes.reduce((sum, pane) => sum + weightOf(pane), 0);
    return {
        sideBySide,
        widths: panes.map((pane) => (pane.fixed ? metrics.fixedPane : (room * weightOf(pane)) / total)),
    };
};

/**
 * The arrangement of `sizeClass` if it fits `width`, else that of the next narrower class that does. The window's
 * class alone is not enough: a host's own chrome (the navigation rail) sits beside the layout, and the theme's
 * token scale widens the fixed panes, so at 840px two panes could leave the flexible one narrower than the list.
 *
 * @param {string} layout a LAYOUT
 * @param {string} sizeClass the window's SIZE_CLASS
 * @param {string} [activePane]
 * @param {number} width the layout's own width
 * @param {ReturnType<import('./metrics').paneMetrics>} metrics
 * @returns {PaneArrangement}
 */
export const fittingArrangement = (layout, sizeClass, activePane, width, metrics) => {
    const start = FALLBACK_CLASSES.indexOf(sizeClass);
    if (start < 0) return paneArrangement(layout, sizeClass, activePane);
    const candidates = FALLBACK_CLASSES.slice(start);
    const fitting = candidates
        .map((candidate) => paneArrangement(layout, candidate, activePane))
        .find((arrangement) => fitsWidth(arrangement, width, metrics));
    return fitting ?? paneArrangement(layout, SIZE_CLASS.MEDIUM, activePane);
};

export default paneArrangement;
