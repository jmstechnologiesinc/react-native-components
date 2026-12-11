import React, { useMemo } from 'react';
import { FlatList, View } from 'react-native';

import { CARD_MEDIA_ASPECT_RATIO } from '../Landing/landingLayout';
import { useFeedColumns } from '../Layout/Feed';
import { useSideInset } from '../Layout/LayoutContext';
import { useWindowSize } from '../Layout/useWindowSize';
import VendorListItem from './VendorListItem';

const keyExtractor = (item) => `vendor-list-${item.id}`;

/**
 * The vendors as MD3's feed (Layout `Feed`), virtualized: one column of cards on a phone and more where they fit,
 * each card as wide as its column. `sections` is each section's `data`, in order, in one feed. With
 * `withPaddingHorizontal` the cards keep the screen's side margins and the header (`ListHeaderComponent`) spans the
 * whole width.
 */
const VendorList = ({ sections, onPress, withPaddingHorizontal, ...props }) => {
    // The system's feed grid (Layout `useFeedColumns`, as `Feed` and DocumentCovers): columns at least
    // `feedColumnMinWidth` wide on every window, its gap between them. That keeps m3's feed (canonical-examples/feed):
    // one column filling the pane on a compact window, more and wider columns as the window grows (owner, 2026-12-02).
    // Its side margins are the system's side inset (`useSideInset`), as a ScreenWrapper section's.
    const sideInset = useSideInset();
    const margin = withPaddingHorizontal ? sideInset : 0;
    const { columns, itemWidth, gap } = useFeedColumns(2 * margin);
    // A card fills its cell, and a cell is its share of the row (a percentage): the cards follow the list's width in
    // the same layout pass, so a resized window never shows them a frame late at the width the list had. The gap is
    // half of it on each side of a cell, the row giving that half back at its edges (the side margins stay exact).
    // A single column's card keeps the side margins itself (FlatList has no row for one column).
    const rowStyle = withPaddingHorizontal
        ? { paddingLeft: margin - gap / 2, paddingRight: margin - gap / 2 }
        : { marginHorizontal: -gap / 2 };
    const cellStyle = { width: `${100 / columns}%`, paddingHorizontal: gap / 2 };
    const cardMargins = withPaddingHorizontal ? { marginLeft: margin, marginRight: margin } : null;
    // The rows as far apart as the columns, the feed's gap (MD3 cards: 8 dp at most between cards), and as much
    // under the last one.
    const separator = useMemo(() => <View style={{ height: gap }} />, [gap]);

    // The cards' photos are fetched once, at their column's width: the width the list is given is its final one from
    // the first frame (`useFeedColumns`), so no photo is fetched at a guess and again. A list kept mounted while
    // hidden keeps the width it was given, and its photos with it.
    const photoWidth = itemWidth;
    // The first screen's photos load at once, not lazily (ImageKit's lazy-loading guide: no image «present in the
    // viewport»; owner, 2026-12-11): as many rows as the window's height holds photos, so a photo in view never waits.
    const { height: windowHeight } = useWindowSize();
    const firstScreen = columns * Math.ceil(windowHeight / (itemWidth / CARD_MEDIA_ASPECT_RATIO));
    const loadingOf = (index) => (index < firstScreen ? 'eager' : undefined);

    return (
        <FlatList
            {...props}
            // React Native does not change a FlatList's columns once it is mounted: a new count is a new list.
            key={`vendor-list-columns-${columns}`}
            data={sections.flatMap((section) => section.data)}
            numColumns={columns}
            columnWrapperStyle={columns > 1 ? rowStyle : undefined}
            keyExtractor={keyExtractor}
            renderItem={({ item, index }) =>
                columns > 1 ? (
                    <View style={cellStyle}>
                        <VendorListItem
                            item={item}
                            photoWidth={photoWidth}
                            loading={loadingOf(index)}
                            onPress={onPress}
                        />
                    </View>
                ) : (
                    <VendorListItem
                        item={item}
                        photoWidth={photoWidth}
                        loading={loadingOf(index)}
                        style={cardMargins}
                        onPress={onPress}
                    />
                )
            }
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            ItemSeparatorComponent={separator}
            ListFooterComponent={separator}
        />
    );
};

export default VendorList;
