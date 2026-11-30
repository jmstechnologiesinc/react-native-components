import React, { Children, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@jmstechnologiesinc/react-native-paper';

import { paneMetrics } from './metrics';
import { useWindowSizeClass } from './useWindowSizeClass';

/**
 * The columns of an MD3 feed (canonical layout «feed») in `width`: as many as fit at least `minWidth`
 * wide (by default `paneMetrics.feedColumnMinWidth`, 360 on every window) with `gap` between them, never fewer than
 * one, and the width each one takes. A column is whole dp, so a row never overflows its width by a
 * fraction and wraps its last item.
 *
 * @param {number} width the width the columns share
 * @param {ReturnType<typeof paneMetrics>} metrics
 * @param {number} gap the space between two columns
 * @param {number} [minWidth] the narrowest a column may be
 * @param {number} [maxColumns] the most columns there may be (a feed of that many items shares its whole width)
 * @returns {{columns: number, itemWidth: number}}
 */
export const feedColumns = (width, metrics, gap, minWidth = metrics.feedColumnMinWidth, maxColumns = Infinity) => {
    const columns = Math.max(1, Math.min(maxColumns, Math.floor((width + gap) / (minWidth + gap))));
    return { columns, itemWidth: Math.max(0, Math.floor((width - gap * (columns - 1)) / columns)) };
};

/**
 * The feed geometry of a block that measures itself: its `onLayout`, the `gap` between its items (both
 * ways) and its columns (`feedColumns`) in its width less `inset`, the horizontal space the block keeps
 * for itself. Until it is measured, the window's width decides, so a feed is laid out at its columns from
 * its first frame, and a rotation or a resized window lays it out again. The window is only that first
 * guess: the columns never depend on its size class.
 *
 * @param {number} [inset] the block's own horizontal margins, both sides together
 * @param {{gap?: number, minWidth?: number, maxColumns?: number}} [options] `gap` between items (default
 *     `spacing.x4`), the narrowest column (default `paneMetrics.feedColumnMinWidth`) and the most columns
 * @returns {{columns: number, itemWidth: number, gap: number, onLayout: (event: object) => void}}
 */
export const useFeedColumns = (inset = 0, { gap: ownGap, minWidth, maxColumns } = {}) => {
    const theme = useTheme();
    const { width: windowWidth } = useWindowSizeClass();
    const [measuredWidth, setMeasuredWidth] = useState(null);
    const onLayout = useCallback((event) => setMeasuredWidth(event.nativeEvent.layout.width), []);
    const gap = ownGap ?? theme.spacing.x4;
    const metrics = paneMetrics(theme);
    return {
        ...feedColumns((measuredWidth ?? windowWidth) - inset, metrics, gap, minWidth, maxColumns),
        gap,
        onLayout,
    };
};

/**
 * MD3's feed canonical layout for a few items (cards): a grid of `feedColumns`, one column on a phone and
 * more where they fit, each item as wide as its column. A card never stretches across a wide window. The
 * block does not scroll: it lays its items out in the host's scroll. A long list scrolls virtualized with
 * `useFeedColumns` (VendorList).
 *
 * @param {{children: React.ReactNode, gap?: number, minWidth?: number, maxColumns?: number, testID?: string}}
 *     props `gap`, `minWidth` and `maxColumns` as `useFeedColumns`'s; testIDs `<testID>` and `<testID>-item-<n>`
 *     (default `feed`)
 */
const Feed = ({ children, gap: ownGap, minWidth, maxColumns, testID = 'feed' }) => {
    const { itemWidth, gap, onLayout } = useFeedColumns(0, { gap: ownGap, minWidth, maxColumns });
    return (
        <View onLayout={onLayout} style={[styles.grid, { gap }]} testID={testID}>
            {Children.toArray(children).map((child, index) => (
                <View key={child.key ?? index} style={{ width: itemWidth }} testID={`${testID}-item-${index}`}>
                    {child}
                </View>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
});

export default Feed;
