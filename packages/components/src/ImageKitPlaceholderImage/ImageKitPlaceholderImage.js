import React, { useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';
import BlurPlaceholder from './BlurPlaceholder';
import ImageKitWebImage from './ImageKitWebImage';
import { keepLoadedPhoto, loadedPhotoOf } from './loadedPhotos';

/**
 * A photo loading as Material Design's site's thumbnails load (m3.material.io, measured 2026-12-04; owner: identical
 * replica): while it loads, a 40 px copy of it (utils' `*Lqip` helpers) blurred behind it (BlurPlaceholder); once it
 * has loaded, the photo whole, at once, with no fade. Two things are not the site's (owner, 2026-12-11):
 * - until its copy arrives its place is `elevation.level1`, the library's cards' surface, for every photo in the
 *   library (the site's `secondaryContainer` is peach in Daxir's scheme);
 * - a photo already loaded at another size stands in for the one loading, with no blur again (loadedPhotos).
 *
 * On the web a photo in ImageKit (`imageKit`, utils' imageKitSource) is ImageKit's React Image (ImageKitWebImage), with
 * its responsive srcset. In an app, and for a photo not in ImageKit, React Native's Image, which draws a photo once it
 * has loaded; its `onLoad` always fires (React Native Web's ImageLoader calls it for cached photos too), so it removes
 * the placeholder.
 *
 * @param {{uri?: string, placeholderUri?: string, imageKit?: object, loading?: 'lazy'|'eager', style?: any,
 *     imageStyle?: any}} props `style` the slot's, `imageStyle` the photo's own (its corners, which its placeholder
 *     and its place take); `loading` and `fetchPriority` the web's: `lazy` as the site's thumbnails (owner,
 *     2026-12-04), `eager` for a photo in the first screen (VendorList) and, with `fetchPriority` `high`, for a page's
 *     main one (PhotoGallery's `priority`)
 */
const ImageKitPlaceholderImage = ({
    uri,
    placeholderUri,
    imageKit,
    loading = 'lazy',
    fetchPriority,
    style,
    imageStyle,
}) => {
    const { colors } = useAppTheme();
    const [loadedUri, setLoadedUri] = useState(null);
    const isLoaded = Boolean(uri) && loadedUri === uri;
    const borderRadius = StyleSheet.flatten(imageStyle)?.borderRadius;
    const place = [{ backgroundColor: colors.elevation.level1, borderRadius }, style];

    if (Platform.OS === 'web' && imageKit) {
        return (
            <View style={place}>
                <ImageKitWebImage
                    imageKit={imageKit}
                    placeholderUri={placeholderUri}
                    imageStyle={imageStyle}
                    loading={loading}
                    fetchPriority={fetchPriority}
                />
            </View>
        );
    }

    const loadedBefore = loadedPhotoOf(placeholderUri);
    const onLoad = () => {
        keepLoadedPhoto(placeholderUri, uri);
        setLoadedUri(uri);
    };
    let placeholder = null;
    if (!isLoaded && loadedBefore) {
        placeholder = (
            <Image
                source={{ uri: loadedBefore }}
                style={[StyleSheet.absoluteFill, imageStyle]}
                accessibilityIgnoresInvertColors
                testID="imagekit-loaded-before"
            />
        );
    } else if (!isLoaded && placeholderUri) {
        placeholder = <BlurPlaceholder uri={placeholderUri} borderRadius={borderRadius} />;
    }

    return (
        <View style={place}>
            {placeholder}
            {uri ? (
                <Image
                    source={{ uri }}
                    onLoad={onLoad}
                    style={[StyleSheet.absoluteFill, imageStyle]}
                    accessibilityIgnoresInvertColors
                    testID="imagekit-image"
                />
            ) : null}
        </View>
    );
};

export default ImageKitPlaceholderImage;
