import React from 'react';

import { StyleSheet, View } from 'react-native';

import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage/ImageKitPlaceholderImage';
import { useAppTheme } from '../Theme/appTheme';
import { IMAGE_SIZE } from '../utils';

// A gallery's thumbnail (IMAGE_SIZE.galleryThumbnail); `size` sets another side, in dp, such as an editable gallery's
// (IMAGE_SIZE.editableThumbnail): the size its photo is fetched at. It loads as every public photo (owner, 2026-12-04:
// m3.material.io's mechanism): `secondaryContainer` until it arrives, its 40 px copy (`lqipUri`,
// imageKitListImagelqip) blurred behind it; a photo just picked has none. Its label is the control's that holds it.
const PhotoGalleryItem = ({ uri, lqipUri, isActive, size }) => {
    const { colors } = useAppTheme();

    return (
        <View
            style={[
                styles.photo,
                size && { width: size, height: size },
                { backgroundColor: colors.secondaryContainer, opacity: isActive ? 1 : 0.5 },
            ]}
        >
            <ImageKitPlaceholderImage uri={uri} placeholderUri={lqipUri} style={StyleSheet.absoluteFill} />
        </View>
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
