import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import ImageBlurLoading from '@jmstechnologiesinc/react-native-image-blur-loading';

import { GALLERY_ASPECT_RATIO, imageKitGalleryImage, imageKitGalleryImageLqip } from '../utils';

/**
 * A gallery's main photo in a frame of its kind's shape (GALLERY_ASPECT_RATIO): the frame holds its place before the
 * photo arrives, and the photo is fetched at the frame's measured width with ImageKit's placeholder behind it. A photo
 * just picked (`{ uri }`, not uploaded yet) shows as it is, fitted the way its kind will be once uploaded.
 *
 * @param {{photo: string|object, kind?: 'product'|'store'|'vehicle'}} props
 */
const PhotoGalleryMainImage = ({ photo, kind = 'product' }) => {
    const [width, setWidth] = useState(0);
    const isPicked = Boolean(photo?.uri);
    const uri = isPicked ? photo.uri : imageKitGalleryImage(photo, width, kind);
    const lqipUri = isPicked ? undefined : imageKitGalleryImageLqip(photo, width, kind);

    return (
        <View
            style={[styles.frame, { aspectRatio: GALLERY_ASPECT_RATIO[kind] }]}
            onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
            testID="photo-gallery-main-image"
        >
            {uri ? (
                <ImageBlurLoading
                    thumbnailSource={{ uri: lqipUri }}
                    source={{ uri }}
                    resizeMode={isPicked && kind === 'product' && photo.kind !== 'food' ? 'contain' : 'cover'}
                    style={StyleSheet.absoluteFill}
                />
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    frame: {
        width: '100%',
    },
});

export default PhotoGalleryMainImage;
