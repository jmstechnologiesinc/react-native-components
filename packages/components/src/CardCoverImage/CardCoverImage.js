import React from 'react';
import { StyleSheet, View } from 'react-native';

import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage/ImageKitPlaceholderImage';
import { useAppTheme } from '../Theme/appTheme';

/** Material's card media keeps its aspect ratio, so a photo keeps its framing on every card width. */
export const CARD_COVER_ASPECT_RATIO = 16 / 9;

/**
 * A card's photo with its loading placeholder (ImageKitPlaceholderImage: `source.lqipUri` blurred behind the photo
 * until it loads): a child of Paper's `Card` in place of `Card.Cover` (whose plain `Image` has no placeholder), with
 * the same shape — Card.Cover's MD3 corners (3 × roundness) — at 16:9 unless `style` sets another ratio. A `source`
 * from utils' imageKitSource also carries `imageKit`, which the web draws with ImageKit's React Image.
 *
 * @param {{source: {uri: string, lqipUri?: string, imageKit?: object}, style?: any, testID?: string}} props
 */
const CardCoverImage = ({ source, style, testID }) => {
    const theme = useAppTheme();
    // Until the photo arrives its place is `secondaryContainer`, as Material Design's site's thumbnails (m3.material.io,
    // measured 2026-12-04; owner: identical replica), and every photo's in the library (ListPhoto, PhotoGalleryItem,
    // ProductView's frame).
    const shape = { borderRadius: 3 * theme.roundness, backgroundColor: theme.colors.secondaryContainer };

    return (
        <View style={[styles.frame, shape, style]} testID={testID}>
            <ImageKitPlaceholderImage
                uri={source?.uri}
                placeholderUri={source?.lqipUri}
                imageKit={source?.imageKit}
                style={styles.image}
                imageStyle={{ borderRadius: shape.borderRadius }}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    frame: {
        aspectRatio: CARD_COVER_ASPECT_RATIO,
        overflow: 'hidden',
    },
    image: {
        flex: 1,
        width: undefined,
        height: undefined,
    },
});

export default CardCoverImage;
