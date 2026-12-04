import React, { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Image } from '@imagekit/react';

import BlurPlaceholder from './BlurPlaceholder';

/**
 * A photo on the web as ImageKit's React SDK draws it (imagekit.io/docs/integration/react): its `Image`, with the
 * responsive srcset it builds for the slot's `width` (the SDK's 1× and 2× candidates, ImageKit's pixel-ratio cap) and
 * lazy loading unless `loading` says otherwise. The browser picks the candidate, and keeps the photo on screen while a
 * resized slot's new one loads. It loads as Material Design's site's thumbnails (m3.material.io, measured 2026-12-04):
 * hidden, with the blurred copy in its place (BlurPlaceholder), until it is `complete` (a cached image) or loaded,
 * then whole, at once.
 *
 * @param {{imageKit: {src: string, urlEndpoint: string, transformation: object[], width: number},
 *     placeholderUri?: string, imageStyle?: any, loading?: 'lazy'|'eager', fetchPriority?: 'high'|'low'|'auto'}} props
 *     `fetchPriority` the `<img>`'s own, which ImageKit's Image passes on
 */
const ImageKitWebImage = ({ imageKit, placeholderUri, imageStyle, loading, fetchPriority }) => {
    const [loadedSrc, setLoadedSrc] = useState(null);
    const isLoaded = loadedSrc === imageKit.src;
    const showWhenComplete = useCallback((img) => img?.complete && setLoadedSrc(imageKit.src), [imageKit.src]);
    const style = StyleSheet.flatten(imageStyle);

    return (
        <>
            {placeholderUri && !isLoaded ? (
                <BlurPlaceholder uri={placeholderUri} borderRadius={style?.borderRadius} />
            ) : null}
            <Image
                {...imageKit}
                ref={showWhenComplete}
                alt=""
                loading={loading}
                fetchPriority={fetchPriority}
                onLoad={() => setLoadedSrc(imageKit.src)}
                style={{ ...FILL, ...style, visibility: isLoaded ? 'visible' : 'hidden' }}
            />
        </>
    );
};

// The slot's whole box: the photo is already cut to the slot's shape (its profile's aspect ratio).
const FILL = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' };

export default ImageKitWebImage;
