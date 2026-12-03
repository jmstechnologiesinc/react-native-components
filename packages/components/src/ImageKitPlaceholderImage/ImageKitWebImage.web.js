import React, { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Image } from '@imagekit/react';

/**
 * A photo on the web as ImageKit's React SDK draws it (imagekit.io/docs/integration/react): its `Image`, with the
 * responsive srcset it builds for the slot's `width` (the SDK's 1× and 2× candidates, ImageKit's pixel-ratio cap) and
 * lazy loading unless `loading` says otherwise. The browser picks the candidate, and keeps the photo on screen while a
 * resized slot's new one loads. Its placeholder is ImageKit's documented one: the blurred copy as the image's
 * background, removed once the image is `complete` (a cached image) or loaded.
 *
 * @param {{imageKit: {src: string, urlEndpoint: string, transformation: object[], width: number},
 *     placeholderUri?: string, imageStyle?: any, loading?: 'lazy'|'eager'}} props
 */
const ImageKitWebImage = ({ imageKit, placeholderUri, imageStyle, loading }) => {
    const [loadedSrc, setLoadedSrc] = useState(null);
    const isLoaded = loadedSrc === imageKit.src;
    const hideWhenComplete = useCallback((img) => img?.complete && setLoadedSrc(imageKit.src), [imageKit.src]);

    return (
        <Image
            {...imageKit}
            ref={hideWhenComplete}
            alt=""
            loading={loading}
            onLoad={() => setLoadedSrc(imageKit.src)}
            style={{
                ...FILL,
                ...StyleSheet.flatten(imageStyle),
                ...(placeholderUri && !isLoaded
                    ? { backgroundImage: `url(${placeholderUri})`, backgroundSize: 'cover' }
                    : null),
            }}
        />
    );
};

// The slot's whole box: the photo is already cut to the slot's shape (its profile's aspect ratio).
const FILL = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' };

export default ImageKitWebImage;
