import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';
import { LayoutContext, useLayoutContext, useSideInset } from './LayoutContext';
import { BODY_WIDTH, tokenScale } from './metrics';
import { useWindowSizeClass } from './useWindowSizeClass';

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
 *   16) instead: the layout has the window's margin (`useSideInset`, owner 2026-12-02).
 *
 * `style` adds to the body's view (a page's vertical padding and the gap between its parts); its side padding is the
 * body's own.
 *
 * @param {{width?: 'full' | 'contained' | 'form', style?: any, testID?: string, children?: React.ReactNode}} props
 */
const Body = ({ width = 'full', style, testID, children }) => {
    const theme = useAppTheme();
    const parent = useLayoutContext();
    const { width: windowWidth } = useWindowSizeClass();
    const maxWidth = bodyMaxWidth(theme, width);
    // None when nested, the pane's own inset inside a pane, else the window's margin (`useSideInset`).
    const margin = useSideInset();
    // The room its parents gave it (beside a navigation rail, a pane's), else the window's.
    const outer = parent.width ?? windowWidth;
    const bodyWidth = maxWidth === null ? outer : Math.min(outer, maxWidth);
    const available = Math.max(0, bodyWidth - 2 * margin);
    const context = useMemo(
        () => ({ width: available, inBody: true, inPane: parent.inPane, paneSlot: false }),
        [available, parent.inPane]
    );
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
