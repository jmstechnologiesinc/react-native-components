import React from 'react';
import { Image, StyleSheet } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';
import { IMAGE_SIZE } from '../utils';

/**
 * A list row's leading photo (a `List.Item` `left`): Paper's `List.Image` (a plain `Image`) at `IMAGE_SIZE.listPhoto`
 * (List.Image's 56 dp, MD3's leading image), the size the rows' ImageKit thumbnails are cut to (`imageKitListImage`).
 * Until it loads its place is `secondaryContainer`, every photo's (Material Design's site's thumbnails, m3.material.io,
 * measured 2026-12-04; owner: identical replica): a thumbnail takes no placeholder.
 * It is decorative: the row's title says what it shows.
 *
 * @param {{uri: string, style?: any}} props `style` is the row's (`List.Item` passes its margins)
 */
const ListPhoto = ({ uri, style }) => {
    const { colors } = useAppTheme();

    return (
        <Image
            source={{ uri }}
            style={[style, styles.photo, { backgroundColor: colors.secondaryContainer }]}
            accessibilityIgnoresInvertColors
            testID="list-image"
        />
    );
};

const styles = StyleSheet.create({
    photo: {
        width: IMAGE_SIZE.listPhoto,
        height: IMAGE_SIZE.listPhoto,
    },
});

export default ListPhoto;
