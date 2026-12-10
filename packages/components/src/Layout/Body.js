import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';
import { LayoutContext, useAvailableWidth, useLayoutContext, useLayoutValue, useSideInset } from './LayoutContext';
import { BODY_WIDTH, tokenScale } from './metrics';

/**
 * The widest a body of `width` (a `BODY_WIDTH` key) gets in the theme's tokens, or `null` when it spans its parent.
 *
 * @param {object} theme a Paper theme
 * @param {string} width `full` | `contained`
 * @returns {?number}
 */
export const bodyMaxWidth = (theme, width) =>
    BODY_WIDTH[width] === null || BODY_WIDTH[width] === undefined ? null : BODY_WIDTH[width] * tokenScale(theme);

/**
 * A page's body: as wide as what holds it up to its `width`'s maximum (`BODY_WIDTH`: `full` none, `contained` 1440),
 * centred. It gives its subtree the width it may use (`useAvailableWidth`), so the panes and parts under it decide by
 * the room they have, never by the window.
 *
 * - The outermost body owns the window's margin: MD3's 16 dp on a compact window, 24 dp from medium up
 *   (`paneMetrics.margin`), inside its own edges, so nothing under it adds side padding of its own. Its width is the
 *   room its parents give it (`LayoutContext`: beside a navigation rail, a pane's, inside a screen's safe-area insets),
 *   else the window's (on the web react-native-web's `clientWidth`, the scrollbar left out), capped at its maximum,
 *   less the margins. It never measures itself: its width is known before the first frame, as Compose's layouts take
 *   their constraints from their parents, and a body on a screen kept mounted under another (React Navigation hides it
 *   with `display: none` on the web, where it would measure 0) keeps its width, so nothing under it is laid out again
 *   when the screen shows.
 * - A body inside another adds no margins: it takes its parent's width, capped at its own maximum.
 * - A body inside a `PaneLayout` pane within the window's margins adds the pane's own inset (`paneMetrics.paneInset`,
 *   16) instead where the pane has a color of its own, none where it has none: the layout has the window's margin
 *   (`useSideInset`, owner 2026-12-02 and 2026-12-04). In a pane with a color of its own it takes no maximum: the pane
 *   bounds it.
 *
 * `style` adds to the body's view (a page's vertical padding and the gap between its parts); its side padding is the
 * body's own.
 *
 * @param {{width?: 'full' | 'contained' | 'form', style?: any, testID?: string, children?: React.ReactNode}} props
 */
const Body = ({ width = 'full', style, testID, children }) => {
    const theme = useAppTheme();
    const parent = useLayoutContext();
    // A pane with a color of its own (or a sheet) is the body's bound already: its edge shows, so a body capped and
    // centred within it would stand off that edge on both sides (owner, 2026-12-04). Elsewhere, its width's maximum.
    const inPaintedPane = parent.inPane && !parent.unpaintedPane;
    const maxWidth = inPaintedPane ? null : bodyMaxWidth(theme, width);
    // None when nested, the pane's own inset inside a pane, else the window's margin (`useSideInset`).
    const margin = useSideInset();
    // The room its parents gave it (beside a navigation rail, a pane's), else the window's (`useAvailableWidth`).
    const outer = useAvailableWidth();
    const bodyWidth = maxWidth === null ? outer : Math.min(outer, maxWidth);
    const available = Math.max(0, bodyWidth - 2 * margin);
    const context = useLayoutValue(parent, { width: available, inBody: true });
    return (
        <View
            testID={testID}
            style={[styles.body, style, { maxWidth: maxWidth ?? undefined, paddingHorizontal: margin }]}
        >
            <LayoutContext.Provider value={context}>{children}</LayoutContext.Provider>
        </View>
    );
};

const styles = StyleSheet.create({
    body: {
        width: '100%',
        alignSelf: 'center',
    },
});

export default Body;
