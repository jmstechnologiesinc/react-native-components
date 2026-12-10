import React from 'react';
import { StyleSheet, View } from 'react-native';

import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage/ImageKitPlaceholderImage';
import { useAppTheme } from '../Theme/appTheme';
import { IMAGE_SIZE } from '../utils';

/**
 * A list row's leading photo (a `List.Item` `left`), in Paper's `List.Image` place and size: `IMAGE_SIZE.listPhoto`
 * (List.Image's 56 dp, MD3's leading image), the size the rows' ImageKit thumbnails are cut to (`imageKitListImage`).
 * It loads as every public photo (owner, 2026-12-04: m3.material.io's mechanism): `secondaryContainer` until it
 * arrives, its 40 px copy (`lqipUri`, imageKitListImagelqip) blurred behind it (ImageKitPlaceholderImage).
 * It is decorative: the row's title says what it shows.
 *
 * Its corners are MD3 Expressive's (owner, 2026-12-08: «make the list item and item image according to material design
 * 3 expressive», every list): Corner/Small, 8 dp (androidx compose material3 tokens/ListTokens.kt
 * ItemLeadingImageExpressiveShape = CornerSmall; Baseline's ItemLeadingImageShape is CornerNone), on Paper's scale
 * (2 × the theme's 4 dp `roundness`).
 *
 * @param {{uri: string, lqipUri?: string, style?: any}} props `style` is the row's (`List.Item` passes its margins)
 */
const ListPhoto = ({ uri, lqipUri, style }) => {
    const { colors, roundness } = useAppTheme();

    return (
        <View
            style={[style, styles.photo, { backgroundColor: colors.secondaryContainer, borderRadius: 2 * roundness }]}
            testID="list-image"
        >
            <ImageKitPlaceholderImage uri={uri} placeholderUri={lqipUri} style={StyleSheet.absoluteFill} />
        </View>
    );
};

const styles = StyleSheet.create({
    photo: {
        width: IMAGE_SIZE.listPhoto,
        height: IMAGE_SIZE.listPhoto,
        overflow: 'hidden',
    },
});

export default ListPhoto;
