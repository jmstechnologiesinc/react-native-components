import React, { useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

import ImageKitWebImage from './ImageKitWebImage';

/**
 * A photo with ImageKit's documented loading placeholder (imagekit.io/docs/integration/react, «Lazy loading with
 * placeholder»): a low-quality blurred copy of the same photo (`buildSrc` with quality 10 and blur 90: utils'
 * `*Lqip` helpers) shown behind the image while it loads, and removed once it has loaded. No fade of its own: the
 * pattern shows the photo as it arrives.
 *
 * On the web a photo in ImageKit (`imageKit`, utils' imageKitSource) is ImageKit's React Image (ImageKitWebImage), with
 * its responsive srcset. In an app, and for a photo not in ImageKit, React Native's Image: ImageKit hides the
 * placeholder on the image's `complete` because a DOM `onLoad` may not fire for a cached image; React Native's
 * `onLoad` always fires (React Native Web's ImageLoader calls it for cached photos too), so it hides it here.
 *
 * @param {{uri?: string, placeholderUri?: string, imageKit?: object, loading?: 'lazy'|'eager', style?: any,
 *     imageStyle?: any}} props `style` the slot's, `imageStyle` the photo's and its placeholder's own (their corners);
 *     `loading` the web's (ImageKit's Image lazy-loads by default; a photo in view at once is `eager`)
 */
const ImageKitPlaceholderImage = ({ uri, placeholderUri, imageKit, loading, style, imageStyle }) => {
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
                />
            </View>
        );
    }

    return (
        <View style={style}>
            {placeholderUri && !isLoaded ? (
                <Image
                    source={{ uri: placeholderUri }}
                    style={[StyleSheet.absoluteFill, imageStyle]}
                    accessibilityIgnoresInvertColors
                    testID="imagekit-placeholder"
                />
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
