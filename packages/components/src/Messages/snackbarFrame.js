import { SNACKBAR_OBSTACLE } from './MessageCenter';

/**
 * The widest a snackbar grows on a wide window: androidx Compose Material 3's `Snackbar` («ContainerMaxWidth = 600.dp»,
 * applied as `widthIn(max = ContainerMaxWidth)`), Google's own MD3 implementation. MD3's guidelines give the rule, not
 * the number: on medium and expanded windows «snackbars should scale horizontally to accommodate longer text strings»
 * and are never «flush to one edge» (m3.material.io, Snackbar › Guidelines › Responsive layout). Owner D1, 2026-12-11.
 */
export const SNACKBAR_MAX_WIDTH = 600;

const overlaps = (start, end, obstacle) => obstacle.x < end && obstacle.x + obstacle.width > start;

/**
 * Where the one snackbar stands in the window (owner D9, 2026-12-11: one spot for every snackbar), from what must stay
 * uncovered:
 * - across: the content beside the navigation, a rail or drawer on screen (`SIDE`) never covered («Avoid placing
 *   snackbars in front of navigation components»); within it, centred (owner D2; «left-aligned or center-aligned if
 *   they are consistently placed on the same spot»), as wide as the content allows up to `SNACKBAR_MAX_WIDTH`, its
 *   `margin` kept on each side;
 * - up: at the bottom, nudged above whatever sits there under it (`BOTTOM`: the navigation bar, a pinned footer, a
 *   FAB; «snackbars can be nudged upwards to avoid overlapping with other UI elements near the bottom, such as FABs or
 *   docked toolbars»).
 * `insets` are the window's safe-area insets; an edge the navigation or an obstacle already covers keeps none.
 *
 * @param {{window: {width: number, height: number}, obstacles: Array<{kind: string, x: number, y: number,
 *     width: number, height: number}>, insets: {left: number, right: number, bottom: number}, margin: number}} input
 * @returns {{left: number, width: number, bottom: number, snackbarWidth: number,
 *     insets: {left: number, right: number, bottom: number}}} the area the snackbar is centred in (window
 *     coordinates), how far above the window's bottom edge it stands, its own width, and the insets still to keep
 */
export const snackbarFrame = ({ window, obstacles, insets, margin }) => {
    let start = 0;
    let end = window.width;
    obstacles
        .filter((obstacle) => obstacle.kind === SNACKBAR_OBSTACLE.SIDE)
        .forEach((obstacle) => {
            if (obstacle.x + obstacle.width / 2 < window.width / 2) {
                start = Math.max(start, obstacle.x + obstacle.width);
            } else {
                end = Math.min(end, obstacle.x);
            }
        });
    const left = start > 0 ? 0 : insets.left;
    const right = end < window.width ? 0 : insets.right;
    // Paper's snackbar keeps the larger side inset on both sides (Snackbar.tsx `paddingHorizontal: Math.max(left,
    // right)`), its `margin` inside that.
    const side = Math.max(left, right);
    const room = Math.max(0, end - start - 2 * side - 2 * margin);
    const snackbarWidth = Math.min(room, SNACKBAR_MAX_WIDTH);
    const snackbarStart = start + side + margin + (room - snackbarWidth) / 2;
    const snackbarEnd = snackbarStart + snackbarWidth;
    const bottom = obstacles
        .filter((obstacle) => obstacle.kind === SNACKBAR_OBSTACLE.BOTTOM)
        .filter((obstacle) => overlaps(snackbarStart, snackbarEnd, obstacle))
        .reduce((highest, obstacle) => Math.max(highest, window.height - obstacle.y), 0);
    return {
        left: start,
        width: end - start,
        bottom,
        snackbarWidth,
        insets: { left, right, bottom: bottom > 0 ? 0 : insets.bottom },
    };
};

export default snackbarFrame;
