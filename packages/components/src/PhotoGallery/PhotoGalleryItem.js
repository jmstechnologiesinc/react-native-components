import React from 'react';

import { StyleSheet } from 'react-native';
import ImageBlurLoading from '@jmstechnologiesinc/react-native-image-blur-loading';

import { IMAGE_SIZE } from '../utils';

const PhotoGalleryItem = ({ uri, lqipUri, isActive }) => (
    <ImageBlurLoading
        thumbnailSource={{ uri: lqipUri }}
        source={{ uri: uri }}
        fastImage={true}
        style={[styles.photo, { opacity: isActive ? 1 : 0.5 }]}
    />
);

const styles = StyleSheet.create({
    photo: {
        height: IMAGE_SIZE.listPhoto,
        width: IMAGE_SIZE.listPhoto,
    },
});

export { styles };
export default PhotoGalleryItem;
