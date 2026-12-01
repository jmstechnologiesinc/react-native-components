import { StyleSheet, View } from 'react-native';
import React from 'react';
import ImageBlurLoading from '@jmstechnologiesinc/react-native-image-blur-loading';

import { IMAGE_SIZE } from '../utils';

const PhotoGalleryMainImage = ({ uri, lqipUri }) => (
    <View style={styles.mainImage}>
        <ImageBlurLoading
            thumbnailSource={{ uri: lqipUri }}
            source={{ uri: uri }}
            fastImage={true}
            style={styles.mainImage}
        />
    </View>
);

const styles = StyleSheet.create({
    mainImage: {
        height: IMAGE_SIZE.galleryMain,
    },
});

export default PhotoGalleryMainImage;
