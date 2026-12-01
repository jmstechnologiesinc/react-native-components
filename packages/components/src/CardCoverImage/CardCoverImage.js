import React from 'react';
import { StyleSheet, View } from 'react-native';

import ImageBlurLoading from '@jmstechnologiesinc/react-native-image-blur-loading';

import { useAppTheme } from '../Theme/appTheme';

/** Material's card media keeps its aspect ratio, so a photo keeps its framing on every card width. */
export const CARD_COVER_ASPECT_RATIO = 16 / 9;

/**
 * A card's photo that shows its low-quality placeholder blurred until the photo loads: a child of Paper's `Card`
 * in place of `Card.Cover` (whose plain `Image` has no placeholder), with the same shape — Card.Cover's MD3 corners
 * (3 × roundness) — at 16:9 unless `style` sets another ratio.
 *
 * @param {{source: {uri: string, lqipUri?: string}, style?: any, testID?: string}} props
 */
const CardCoverImage = ({ source, style, testID }) => {
    const theme = useAppTheme();
    const shape = { borderRadius: 3 * theme.roundness, backgroundColor: theme.colors.surfaceVariant };

    return (
        <View style={[styles.frame, shape, style]} testID={testID}>
            <ImageBlurLoading
                thumbnailSource={{ uri: source?.lqipUri }}
                source={{ uri: source?.uri }}
                fastImage={true}
                style={[styles.image, { borderRadius: shape.borderRadius }]}
                accessibilityIgnoresInvertColors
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
