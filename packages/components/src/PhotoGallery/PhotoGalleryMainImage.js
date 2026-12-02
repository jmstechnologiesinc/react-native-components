import { StyleSheet, View } from 'react-native';
import React from 'react';
import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage/ImageKitPlaceholderImage';
import { IMAGE_SIZE } from '../utils';

// `style`: a framed gallery's own size for the photo (PhotoGallery `aspectRatio`), over the band's height.
// `accessibilityLabel` names the photo, once for its placeholder and the photo over it; without it, it is decorative.
// `lqipUri` is ImageKit's loading placeholder, behind the photo until it loads (ImageKitPlaceholderImage); `imageKit`
// what the web draws it from with ImageKit's React Image, loaded at once (`eager`): a gallery's photo is in view as it
// opens, and ImageKit lazy-loads only what is not («Any image that is present in the viewport … should not be lazy
// loaded»).
const PhotoGalleryMainImage = ({ uri, lqipUri, imageKit, style, accessibilityLabel }) => (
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
        />
    </View>
);

const styles = StyleSheet.create({
    mainImage: {
        height: IMAGE_SIZE.galleryMain,
    },
});

export default PhotoGalleryMainImage;
