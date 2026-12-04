import { StyleSheet, View } from 'react-native';
import React from 'react';
import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage/ImageKitPlaceholderImage';
import { IMAGE_SIZE } from '../utils';

// `style`: a framed gallery's own size for the photo (PhotoGalleryFrame), over the band's height. `resizeMode` how a
// photo not cut by ImageKit (one just picked) fills it. `accessibilityLabel` names the photo, once for its placeholder
// and the photo over it; without it, it is decorative. `lqipUri` is ImageKit's loading placeholder, behind the photo
// until it loads (ImageKitPlaceholderImage); `imageKit` the web's ImageKit React Image source (utils imageKitSource),
// loaded at once: the main photo is the one in view.
const PhotoGalleryMainImage = ({ uri, lqipUri, imageKit, resizeMode = 'cover', style, accessibilityLabel }) => (
    <View
        style={[styles.mainImage, style]}
        accessible={Boolean(accessibilityLabel)}
        accessibilityRole={accessibilityLabel ? 'image' : undefined}
        accessibilityLabel={accessibilityLabel}
    >
        <ImageKitPlaceholderImage
            uri={uri}
            placeholderUri={lqipUri}
            imageKit={imageKit}
            loading="eager"
            style={[styles.mainImage, style]}
            imageStyle={{ resizeMode }}
        />
    </View>
);

const styles = StyleSheet.create({
    mainImage: {
        height: IMAGE_SIZE.galleryMain,
    },
});

export default PhotoGalleryMainImage;
