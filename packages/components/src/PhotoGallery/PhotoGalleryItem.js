import React from 'react';

import { StyleSheet } from 'react-native';
import ImageBlurLoading from '@jmstechnologiesinc/react-native-image-blur-loading';

import { imageKitListImage, LIST_IMAGE_SIZE } from '../utils';

/**
 * A gallery's thumbnail (LIST_IMAGE_SIZE, square), cut the way its gallery's kind cuts thumbnails. A thumbnail takes
 * no placeholder (plan §5). A photo just picked (`{ uri }`) shows as it is.
 *
 * @param {{photo: string|object, kind?: 'product'|'store'|'vehicle', isActive: boolean}} props
 */
const PhotoGalleryItem = ({ photo, kind = 'product', isActive }) => (
    <ImageBlurLoading
        thumbnailSource={{ uri: undefined }}
        source={{ uri: photo?.uri ? photo.uri : imageKitListImage(photo, LIST_IMAGE_SIZE, kind) }}
        style={[styles.photo, { opacity: isActive ? 1 : 0.5 }]}
    />
);

const styles = StyleSheet.create({
    photo: {
        height: LIST_IMAGE_SIZE,
        width: LIST_IMAGE_SIZE,
    },
});

export { styles };
export default PhotoGalleryItem;
