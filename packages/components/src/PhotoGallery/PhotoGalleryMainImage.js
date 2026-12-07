import { StyleSheet, View } from 'react-native';
import React from 'react';
import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage/ImageKitPlaceholderImage';
import { IMAGE_SIZE } from '../utils';

// `style`: a framed gallery's own size for the photo (PhotoGalleryFrame), over the band's height; `borderRadius` the
// frame's inner corner, which the photo and its loading placeholder carry themselves. `resizeMode` how a
// photo not cut by ImageKit (one just picked) fills it. `accessibilityLabel` names the photo, once for its placeholder
// and the photo over it; without it, it is decorative. `lqipUri` is its loading placeholder, blurred behind the photo
// until it loads (ImageKitPlaceholderImage); `imageKit` the web's ImageKit React Image source (utils imageKitSource),
// loaded lazily as every photo (owner, 2026-12-04: as m3.material.io's thumbnails) unless it is the page's `priority`
// photo: then at once and first (`eager`, `fetchPriority` `high`), as the largest photo in view at load (web.dev,
// «Optimize Largest Contentful Paint»; ImageKit's lazy-loading guide: do not lazy load images in the viewport).
const PhotoGalleryMainImage = ({
    uri,
    lqipUri,
    imageKit,
    resizeMode = 'cover',
    style,
    borderRadius,
    accessibilityLabel,
    priority = false,
}) => (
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
            loading={priority ? 'eager' : undefined}
            fetchPriority={priority ? 'high' : undefined}
            style={[styles.mainImage, style]}
            imageStyle={{ resizeMode, borderRadius }}
        />
    </View>
);

const styles = StyleSheet.create({
    mainImage: {
        height: IMAGE_SIZE.galleryMain,
    },
});

export default PhotoGalleryMainImage;
