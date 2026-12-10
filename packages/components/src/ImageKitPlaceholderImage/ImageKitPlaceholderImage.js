import React, { useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

import BlurPlaceholder from './BlurPlaceholder';
import ImageKitWebImage from './ImageKitWebImage';

/**
 * A photo loading as Material Design's site's thumbnails load (m3.material.io, measured 2026-12-04; owner: identical
 * replica): while it loads, a 40 px copy of it (utils' `*Lqip` helpers) blurred behind it (BlurPlaceholder); once it
 * has loaded, the photo whole, at once, with no fade.
 *
 * On the web a photo in ImageKit (`imageKit`, utils' imageKitSource) is ImageKit's React Image (ImageKitWebImage), with
 * its responsive srcset. In an app, and for a photo not in ImageKit, React Native's Image, which draws a photo once it
 * has loaded; its `onLoad` always fires (React Native Web's ImageLoader calls it for cached photos too), so it removes
 * the placeholder.
 *
 * @param {{uri?: string, placeholderUri?: string, imageKit?: object, loading?: 'lazy'|'eager', style?: any,
 *     imageStyle?: any}} props `style` the slot's, `imageStyle` the photo's own (its corners, which its placeholder
 *     takes); `loading` and `fetchPriority` the web's: `lazy` as the site's thumbnails (owner, 2026-12-04), and a
 *     page's main photo `eager` with `fetchPriority` `high` (PhotoGallery's `priority`)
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
    const [loadedUri, setLoadedUri] = useState(null);
    const isLoaded = Boolean(uri) && loadedUri === uri;

    if (Platform.OS === 'web' && imageKit) {
        return (
            <View style={style}>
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

    return (
        <View style={style}>
            {placeholderUri && !isLoaded ? (
                <BlurPlaceholder uri={placeholderUri} borderRadius={StyleSheet.flatten(imageStyle)?.borderRadius} />
            ) : null}
            {uri ? (
                <Image
                    source={{ uri }}
                    onLoad={() => setLoadedUri(uri)}
                    style={[StyleSheet.absoluteFill, imageStyle]}
                    accessibilityIgnoresInvertColors
                    testID="imagekit-image"
                />
            ) : null}
        </View>
    );
};

export default ImageKitPlaceholderImage;
