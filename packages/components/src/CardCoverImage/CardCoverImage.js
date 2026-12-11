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
 * @param {{source: {uri: string, lqipUri?: string, imageKit?: object}, loading?: 'lazy'|'eager', style?: any,
 *     testID?: string}} props `loading` the web's: `eager` for a card in the first screen (ImageKitPlaceholderImage)
 */
const CardCoverImage = ({ source, loading, style, testID }) => {
    const theme = useAppTheme();
    const shape = { borderRadius: 3 * theme.roundness };

    return (
        <View style={[styles.frame, shape, style]} testID={testID}>
            <ImageKitPlaceholderImage
                uri={source?.uri}
                placeholderUri={source?.lqipUri}
                imageKit={source?.imageKit}
                loading={loading}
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
