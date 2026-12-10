import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, List, Modal, Portal, TouchableRipple } from 'react-native-paper';

import { accessibilityProps, isWeb } from '../accessibility';
import DocumentViewer from '../DocumentViewer/DocumentViewer';
import { paneMetrics } from '../Layout/metrics';
import { useLayoutWidth } from '../Layout/useLayoutWidth';
import SheetHeader from '../Layout/SheetHeader';
import ListItem from '../List/ListItem';
import { localized } from '../Localization/Localization';
import { PDF_MIME_TYPE } from '../ImagePicker/utils';
import { useAppTheme } from '../Theme/appTheme';
import { CARD_COVER_ASPECT_RATIO } from '../CardCoverImage/CardCoverImage';

// Card.Cover's own frame is a fixed height; a document photo keeps the card media's 16:9 at every width instead.
const COVER_STYLE = { height: undefined, aspectRatio: CARD_COVER_ASPECT_RATIO };

/**
 * Two covers or more: a Material 3 hero carousel, one large item with the next one peeking, or all of them whole, side
 * by side and sharing the width, where each one is at least as wide as a column of the feed
 * (`paneMetrics.feedColumnMinWidth`, 360 dp on every window: Layout `feedColumns`). A cover is Card.Cover's 16:9, so its height follows the width it is given.
 *
 * The carousel's measures are Material's (material-components-android carousel): it snaps to an item, items stand
 * 8 dp apart, and the item that peeks is a small item of at most 56 dp (`m3_carousel_small_item_size_max`), here the
 * theme's `spacing.x2` and `spacing.x14`. The large item is what the measured width leaves. Paper has no carousel, so
 * a horizontal ScrollView snaps item by item: on iOS and Android by `snapToInterval`, which overrides `pagingEnabled`
 * there, and on the web by `pagingEnabled`, the one snapping prop react-native-web implements (CSS scroll snap). On
 * the web its scrollbar shows: a mouse has no swipe, and the scrollbar is its way to the next item. The item it rests
 * on is followed from the scroll position, so a new width (a rotation, a resized window) scrolls back to it.
 */
const CoverCarousel = ({ covers, renderCover, testID }) => {
    const theme = useAppTheme();
    const { spacing } = theme;
    const coverMinWidth = paneMetrics(theme).feedColumnMinWidth;
    // Its width inside the card's own padding, read before the first paint (`useLayoutWidth`): the covers are drawn at
    // their size from the first frame.
    const [frameRef, width] = useLayoutWidth();
    const carouselRef = useRef(null);
    const restingItem = useRef(0);

    const gap = spacing.x2;
    const itemWidth = Math.max(0, width - spacing.x14 - gap);
    const interval = itemWidth + gap;
    // An item rests where it starts, but the scroll view stops at its end, where the last item shows whole and the
    // one before it peeks.
    const lastOffset = Math.max(0, covers.length * interval - gap - width);
    const restOf = (index) => Math.min(index * interval, lastOffset);
    const itemAt = (offset) =>
        covers.reduce(
            (nearest, _cover, index) =>
                Math.abs(restOf(index) - offset) < Math.abs(restOf(nearest) - offset) ? index : nearest,
            0
        );

    const share = (width - (covers.length - 1) * gap) / covers.length;
    const fitWhole = share >= coverMinWidth;

    // `restOf` changes only with these two.
    useEffect(() => {
        carouselRef.current?.scrollTo({ x: restOf(restingItem.current), animated: false });
    }, [interval, lastOffset]);

    const coversAt = (coverWidth) =>
        covers.map((cover, index) => renderCover(cover, index, { style: { width: coverWidth } }));

    return (
        <View ref={frameRef} testID={`${testID}-covers`}>
            {fitWhole ? (
                <View style={{ flexDirection: 'row', gap }}>{coversAt(Math.floor(share))}</View>
            ) : (
                <ScrollView
                    ref={carouselRef}
                    horizontal
                    pagingEnabled
                    snapToInterval={interval}
                    snapToAlignment="start"
                    decelerationRate="fast"
                    disableIntervalMomentum
                    showsHorizontalScrollIndicator={isWeb()}
                    onScroll={(event) => {
                        restingItem.current = itemAt(event.nativeEvent.contentOffset.x);
                    }}
                    // Every event (16 ms or less turns throttling off on the phone): the handler only notes an index.
                    // react-native-web, without it, reports only the first one.
                    scrollEventThrottle={16}
                    contentContainerStyle={{ gap }}
                    testID={`${testID}-carousel`}
                >
                    {coversAt(itemWidth)}
                </ScrollView>
            )}
        </View>
    );
};

/**
 * The photos of a document the partner has taken and not sent yet (DocumentRequirementCard `covers`), in order: one is
 * the card's cover; more are a carousel, or side by side where they fit (CoverCarousel). Each photo is an image button
 * a screen reader names by its `label`: it opens the library's DocumentViewer full screen, on that page, to check it
 * before sending (zoom, rotation, and the sides of a two-page document, named by their labels). A PDF (`mimeType`
 * `application/pdf`, owner 2026-11-18) is no image: its cover is the file, its icon and its `name`, and the viewer is
 * told its type.
 *
 * @param {{covers: Array<{uri: string, label: string, mimeType?: string, name?: string}>, testID: string}} props
 */
const DocumentCovers = ({ covers, testID }) => {
    const { colors } = useAppTheme();
    const window = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const [viewing, setViewing] = useState(false);
    const [page, setPage] = useState(0);

    const open = (index) => {
        setPage(index);
        setViewing(true);
    };
    const close = () => setViewing(false);
    const shown = covers[page] ?? covers[0];
    const sides = covers.length > 1 ? covers.map(({ label }, index) => ({ value: String(index), label })) : undefined;

    // react-native-web gives `imagebutton` no web role; there an image that opens is a button named by its label.
    const renderCover = ({ uri, label, mimeType, name }, index, props) => {
        const pdf = mimeType === PDF_MIME_TYPE;
        return (
            <TouchableRipple
                key={String(index)}
                onPress={() => open(index)}
                {...accessibilityProps({ role: isWeb() || pdf ? 'button' : 'imagebutton', label })}
                {...props}
                testID={`${testID}-cover-${index}`}
            >
                {pdf ? (
                    <ListItem
                        title={label}
                        description={name}
                        left={(iconProps) => <List.Icon {...iconProps} icon="file-pdf-box" />}
                    />
                ) : (
                    <Card.Cover source={{ uri }} style={COVER_STYLE} />
                )}
            </TouchableRipple>
        );
    };

    return (
        <>
            {covers.length < 2 ? (
                covers.map((cover, index) => renderCover(cover, index))
            ) : (
                <CoverCarousel covers={covers} renderCover={renderCover} testID={testID} />
            )}
            <Portal>
                <Modal
                    visible={viewing}
                    onDismiss={close}
                    overlayAccessibilityLabel={localized('global.close')}
                    // Paper's Modal centres its content between the safe-area insets, on the phone inside a Pressable
                    // that cannot stretch: the viewer is given that whole height.
                    contentContainerStyle={{
                        height: window.height - insets.top - insets.bottom,
                        backgroundColor: colors.surface,
                    }}
                    testID={`${testID}-viewer`}
                >
                    <SheetHeader title={shown?.label} onClose={close} testID={`${testID}-viewer-header`} />
                    <DocumentViewer
                        source={
                            shown ? { uri: shown.uri, ...(shown.mimeType ? { mimeType: shown.mimeType } : {}) } : null
                        }
                        sides={sides}
                        side={String(page)}
                        onSideChange={(value) => setPage(Number(value))}
                        testID={`${testID}-viewer-document`}
                    />
                </Modal>
            </Portal>
        </>
    );
};

export default DocumentCovers;
