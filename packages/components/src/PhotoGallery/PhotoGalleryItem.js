import React from 'react';

import { Image, StyleSheet } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';
import { IMAGE_SIZE } from '../utils';

// A gallery's thumbnail (IMAGE_SIZE.galleryThumbnail); `size` sets another side, in dp, such as an editable gallery's
// (IMAGE_SIZE.editableThumbnail): the size its photo is fetched at. Until it loads its place is `secondaryContainer`,
// every photo's (m3.material.io's thumbnails, measured 2026-12-04; owner: identical replica): a thumbnail takes no
// placeholder. Its label is the control's that holds it.
const PhotoGalleryItem = ({ uri, isActive, size }) => {
    const { colors } = useAppTheme();

    return (
        <Image
            source={{ uri }}
            style={[
                styles.photo,
                size && { width: size, height: size },
                { backgroundColor: colors.secondaryContainer, opacity: isActive ? 1 : 0.5 },
            ]}
            accessibilityIgnoresInvertColors
        />
    );
};

const styles = StyleSheet.create({
    photo: {
        height: IMAGE_SIZE.galleryThumbnail,
        width: IMAGE_SIZE.galleryThumbnail,
    },
});

export { styles };
export default PhotoGalleryItem;
