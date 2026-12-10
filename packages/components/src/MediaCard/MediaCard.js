import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, Icon, Text } from 'react-native-paper';

import { interpunct } from '@jmstechnologiesinc/commons';
import CardCoverImage from '../CardCoverImage/CardCoverImage';
import CardTouchable from '../CardTouchable/CardTouchable';
import { useAppTheme } from '../Theme/appTheme';
import { imageKitGallerySource } from '../utils';

/** The shape of each orientation's photo (see MediaCard). */
export const MEDIA_ASPECT_RATIO = Object.freeze({ vertical: 16 / 9, horizontal: 3 / 2 });

/** The horizontal card's photo width, in dp: the sample's 158 (Figma 45:5995). */
const HORIZONTAL_MEDIA_WIDTH = 158;

/**
 * The video card of Google's Android Adaptive UI Samples, Media (Figma «Media / Video Card», node 45:6007, property
 * Orientation), as a generic image-led card: what it shows (a video, a store, a promotion, a product) is its caller's.
 * Read from the file's properties panel (2026-12-02), every colour a scheme role:
 * - Vertical (44:3323): at least 160 wide, the photo over the text, 8 apart (`spacing.x2`); the text's two blocks 4
 *   apart (`spacing.x1`);
 * - Horizontal (45:6006): the photo 158 wide at the leading side, the text beside it, 12 apart (`spacing.x3`); the
 *   text's blocks pushed to its top and bottom, 8 inside them (`spacing.x2`), and 12 from the card's edges, with or
 *   without the photo (the episode card's text, 160:11276: the video card's has none);
 * - both: corner 8 (`roundness × 2`), no fill; the photo corner 8, `secondaryContainer` until it loads (the
 *   sample's, and every photo's: m3.material.io's thumbnails, owner 2026-12-04); the title
 *   `titleSmall` and the subtitle `bodyMedium`, `onSurface`, nothing between them; the metadata line `labelMedium`
 *   `onSurfaceVariant`, its items 8 apart, at the layer's 80 % opacity.
 *
 * Photo shapes (listed deviation): the sample draws its photos at fixed heights (185 × 109, 158 × 108) that keep no
 * ratio as a card resizes; the card keeps one, the nearest standard one: 16:9 vertical (Card.Cover's, the library's card
 * media) and 3:2 horizontal (Android's ratio list), fetched cut to it through ImageKit.
 *
 * Built on Paper's `Card` (contained, no fill) and `CardCoverImage`, as the product card (ProductList.Card), so both
 * share one foundation. Selected, it is filled `surfaceContainerHigh`, the product card's selection (a Daxir decision:
 * the sample's video card has no selected state). Paper's `Card` draws no hover, focus, pressed or disabled state: the
 * content is pressed through CardTouchable (Paper's TouchableRipple, MD3's state layer, and the disabled opacity).
 *
 * @param {{title: string, subtitle?: string, subtitleLines?: number, metadata?: string[], photo?: string|object,
 *     photoKind?: 'product'|'store', photoWidth?: number, withMedia?: boolean, orientation?: 'vertical'|'horizontal',
 *     trailing?: string|number, trailingIcon?: string, selected?: boolean, disabled?: boolean, onPress?: () => void,
 *     testID?: string}} props
 *     `photoWidth` the vertical card's width (its column's), the width the photo is fetched at; the horizontal photo is
 *     always 158; `withMedia={false}` drops the photo's slot (an item that has none: the text takes the card);
 *     `subtitleLines` the subtitle's line count (1 in the sample, as many as it takes when 0); `metadata` the bottom
 *     line's items; `trailing` a count at the bottom line's trailing end, the metadata at its leading one (the episode
 *     card's place, Figma 160:11281), after `trailingIcon` as the video card's views (Figma 45:6002): a menu item's units
 *     in the cart, owner 2026-12-03
 */
const MediaCard = ({
    title,
    subtitle,
    subtitleLines = 1,
    metadata = [],
    photo,
    photoKind = 'store',
    photoWidth,
    withMedia = true,
    orientation = 'vertical',
    trailing,
    trailingIcon,
    selected = false,
    disabled = false,
    onPress,
    testID = 'media-card',
}) => {
    const { colors, spacing, roundness } = useAppTheme();
    const horizontal = orientation === 'horizontal';
    const aspectRatio = MEDIA_ASPECT_RATIO[orientation];
    const fetchWidth = horizontal ? HORIZONTAL_MEDIA_WIDTH : photoWidth;
    const card = {
        backgroundColor: selected ? colors.surfaceContainerHigh : 'transparent',
        borderRadius: roundness * 2,
    };
    const content = horizontal ? { flexDirection: 'row' } : { gap: spacing.x2, minWidth: VERTICAL_MIN_WIDTH };
    // The horizontal photo keeps its size at the card's top when the text is taller (Figma 45:5995, fixed, in a row
    // aligned to the top): the row's default stretch would make it as tall as the text.
    const media = {
        aspectRatio,
        borderRadius: roundness * 2,
        backgroundColor: colors.secondaryContainer,
        ...(horizontal ? { width: HORIZONTAL_MEDIA_WIDTH, alignSelf: 'flex-start' } : null),
    };
    const trailingIconSize = spacing.x5;
    // The horizontal text keeps 12 on both sides, as the episode card's text (Figma 160:11276, left and right 12, no gap
    // from the photo): the photo's 12 apart, and the card's edges 12 away without one; the video card's text runs to
    // the card's edges, which shows once the card is filled (selected).
    const info = horizontal
        ? { flex: 1, justifyContent: 'space-between', paddingVertical: spacing.x2, paddingHorizontal: spacing.x3 }
        : { gap: spacing.x1 };
    const hasTrailing = trailing !== undefined && trailing !== null && trailing !== '';

    return (
        <Card mode="contained" style={card}>
            <CardTouchable
                onPress={onPress}
                disabled={disabled}
                selected={selected}
                label={title}
                radius={card.borderRadius}
                contentStyle={content}
                testID={testID}
            >
                {withMedia ? (
                    <CardCoverImage
                        source={
                            photo && fetchWidth
                                ? imageKitGallerySource(photo, fetchWidth, photoKind, aspectRatio)
                                : undefined
                        }
                        style={media}
                        testID={`${testID}-photo`}
                    />
                ) : null}
                <View style={info}>
                    <View>
                        <Text variant="titleSmall" style={{ color: colors.onSurface }}>
                            {title}
                        </Text>
                        {subtitle ? (
                            <Text
                                variant="bodyMedium"
                                numberOfLines={subtitleLines || undefined}
                                style={{ color: colors.onSurface }}
                            >
                                {subtitle}
                            </Text>
                        ) : null}
                    </View>
                    {metadata.length > 0 || hasTrailing ? (
                        // With `trailingIcon` the line is the icon's height with or without the count, as the video
                        // card's views line (Figma 45:6002, 20): a count appearing does not move the card's text.
                        <View style={[styles.bottomLine, trailingIcon ? { minHeight: trailingIconSize } : null]}>
                            {metadata.length > 0 ? (
                                <Text
                                    variant="labelMedium"
                                    style={[styles.metadata, { color: colors.onSurfaceVariant }]}
                                >
                                    {interpunct(metadata)}
                                </Text>
                            ) : null}
                            {hasTrailing ? (
                                <View style={[styles.trailing, { gap: spacing.x1 }]} testID={`${testID}-trailing`}>
                                    {trailingIcon ? (
                                        <Icon
                                            source={trailingIcon}
                                            size={trailingIconSize}
                                            color={colors.onSurfaceVariant}
                                        />
                                    ) : null}
                                    <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
                                        {trailing}
                                    </Text>
                                </View>
                            ) : null}
                        </View>
                    ) : null}
                </View>
            </CardTouchable>
        </Card>
    );
};

// The vertical card's minimum width, in dp (Figma 44:3323 «Ancho mínimo» 160).
const VERTICAL_MIN_WIDTH = 160;

const styles = StyleSheet.create({
    // The bottom line's two ends, as the sample's episode card lays its track info out (Figma 160:11281, horizontal,
    // space-between): the metadata at the leading end, `trailing` at the trailing one.
    bottomLine: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    // The sample's metadata layer at 80 % opacity (Figma 43:11307); it wraps before it pushes `trailing` out.
    metadata: {
        opacity: 0.8,
        flexShrink: 1,
    },
    // A count as the sample draws its views (Figma «View Count» 45:6002: a 20 dp icon, 4 apart from the number, in the
    // metadata layer's 80 %), at the line's end, where the episode card puts its duration, even without metadata.
    trailing: {
        flexDirection: 'row',
        alignItems: 'center',
        opacity: 0.8,
        marginStart: 'auto',
    },
});

export default MediaCard;
