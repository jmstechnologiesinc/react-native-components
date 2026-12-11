import React, { Children } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';
import { useAvailableWidth } from './LayoutContext';
import { paneMetrics } from './metrics';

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
 * The feed geometry of a block: the `gap` between its items (both ways) and its columns (`feedColumns`) in the width
 * its parents give it (`useAvailableWidth`: its pane's, its body's, else the window's) less `inset`, the horizontal
 * space the block keeps for itself. That width is known before the first frame (the window's adaptive info, never a
 * measurement), so a feed is drawn once at its columns, as Compose's adaptive grid takes its columns from the
 * constraints its pane gives it; a rotation or a resized window lays it out again in the same render.
 *
 * @param {number} [inset] the block's own horizontal margins, both sides together
 * @param {{gap?: number, minWidth?: number, maxColumns?: number}} [options] `gap` between items (default
 *     `spacing.x2`, 8: a feed's items are cards, and MD3 puts at most 8 dp between cards, m3.material.io/components/
 *     cards/specs «Padding between cards: 8dp max»; owner 2026-12-02, spacing audit §7), the narrowest column (default
 *     `paneMetrics.feedColumnMinWidth`) and the most columns
 * @returns {{columns: number, itemWidth: number, gap: number}}
 */
export const useFeedColumns = (inset = 0, { gap: ownGap, minWidth, maxColumns } = {}) => {
    const theme = useAppTheme();
    const width = useAvailableWidth();
    const gap = ownGap ?? theme.spacing.x2;
    const metrics = paneMetrics(theme);
    return { ...feedColumns(width - inset, metrics, gap, minWidth, maxColumns), gap };
};

/**
 * MD3's feed canonical layout for a few items (cards): a grid of `feedColumns`, one column on a phone and
 * more where they fit, each item as wide as its column. A card never stretches across a wide window. The
 * block does not scroll: it lays its items out in the host's scroll. A long list scrolls virtualized with
 * `useFeedColumns` (VendorList).
 *
 * @param {{children: React.ReactNode, gap?: number, rowGap?: number, minWidth?: number, maxColumns?: number,
 *     testID?: string}} props `gap`, `minWidth` and `maxColumns` as `useFeedColumns`'s; `rowGap` between its rows where
 *     it is not the columns' `gap` (list items, which MD3 keeps together: 0); testIDs `<testID>` and
 *     `<testID>-item-<n>` (default `feed`)
 */
const Feed = ({ children, gap: ownGap, rowGap, minWidth, maxColumns, testID = 'feed' }) => {
    const { itemWidth, gap } = useFeedColumns(0, { gap: ownGap, minWidth, maxColumns });
    return (
        <View style={[styles.grid, rowGap === undefined ? { gap } : { columnGap: gap, rowGap }]} testID={testID}>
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
