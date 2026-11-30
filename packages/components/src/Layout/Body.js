import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@jmstechnologiesinc/react-native-paper';

import { LayoutContext, useLayoutContext } from './LayoutContext';
import { BODY_WIDTH, paneMetrics, tokenScale } from './metrics';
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
 *   (`paneMetrics.margin`), inside its own edges, so nothing under it adds side padding of its own. Its width is known
 *   from the first frame: the window's (on the web react-native-web's `clientWidth`, the scrollbar left out) capped at
 *   its maximum, less the margins. It then measures itself and keeps that measurement for as long as the window and
 *   the maximum it was measured for stay the same, so a host's own insets (a phone's landscape safe area) or a
 *   scrollbar the window's width does not report are corrected, and a resized window never shows a stale width.
 * - A body inside another (or inside a pane) adds no margins and never reads the window: it takes its parent's width,
 *   capped at its own maximum.
 *
 * `style` adds to the body's view (a page's vertical padding and the gap between its parts); its side padding is the
 * body's own.
 *
 * @param {{width?: 'full' | 'contained' | 'form', style?: any, testID?: string, children?: React.ReactNode}} props
 */
const Body = ({ width = 'full', style, testID, children }) => {
    const theme = useTheme();
    const parent = useLayoutContext();
    const { sizeClass, width: windowWidth } = useWindowSizeClass();
    const maxWidth = bodyMaxWidth(theme, width);
    const nested = parent.inBody;
    const margin = nested ? 0 : paneMetrics(theme, sizeClass).margin;
    const outer = nested ? parent.width : windowWidth;
    const derived = maxWidth === null ? outer : Math.min(outer, maxWidth);
    // The measured width, with the derived width it was measured for: a measurement only stands for that input.
    const [measured, setMeasured] = useState(null);
    const derivedRef = useRef(derived);
    derivedRef.current = derived;
    const onLayout = useCallback((event) => {
        const next = { forDerived: derivedRef.current, width: event.nativeEvent.layout.width };
        setMeasured((previous) =>
            previous && previous.forDerived === next.forDerived && previous.width === next.width ? previous : next
        );
    }, []);
    const bodyWidth = !nested && measured && measured.forDerived === derived ? measured.width : derived;
    const available = Math.max(0, bodyWidth - 2 * margin);
    const context = useMemo(() => ({ width: available, inBody: true, paneSlot: false }), [available]);
    return (
        <View
            onLayout={nested ? undefined : onLayout}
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
