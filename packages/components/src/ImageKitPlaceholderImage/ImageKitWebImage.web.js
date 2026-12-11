import React, { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Image } from '@imagekit/react';

import BlurPlaceholder from './BlurPlaceholder';
import { keepLoadedPhoto, loadedPhotoOf } from './loadedPhotos';

/**
 * A photo on the web as ImageKit's React SDK draws it (imagekit.io/docs/integration/react): its `Image`, with the
 * responsive srcset it builds (utils' imageKitSource: the same at every width, the slot's in `sizes`) and lazy loading
 * unless `loading` says otherwise. The browser picks the candidate, and keeps the photo on screen while a resized
 * slot's new one loads (HTML «Reacting to environment changes»). It loads as Material Design's site's thumbnails
 * (m3.material.io, measured 2026-12-04): hidden, with the blurred copy in its place (BlurPlaceholder), until it is
 * `complete` (a cached image) or loaded, then whole, at once. One already loaded before (loadedPhotos) has that photo in
 * its place instead, from the images the browser already holds (HTML «list of available images»).
 *
 * @param {{imageKit: {src: string, urlEndpoint: string, transformation: object[], sizes: string,
 *     deviceBreakpoints: number[], imageBreakpoints: number[]}, placeholderUri?: string, imageStyle?: any,
 *     loading?: 'lazy'|'eager', fetchPriority?: 'high'|'low'|'auto'}} props `fetchPriority` the `<img>`'s own, which
 *     ImageKit's Image passes on
 */
const ImageKitWebImage = ({ imageKit, placeholderUri, imageStyle, loading, fetchPriority }) => {
    const [loadedSrc, setLoadedSrc] = useState(null);
    const isLoaded = loadedSrc === imageKit.src;
    const loadedBefore = loadedPhotoOf(placeholderUri);
    const onLoaded = useCallback(
        (img) => {
            keepLoadedPhoto(placeholderUri, img.currentSrc);
            setLoadedSrc(imageKit.src);
        },
        [imageKit.src, placeholderUri]
    );
    const showWhenComplete = useCallback((img) => img?.complete && onLoaded(img), [onLoaded]);
    const style = StyleSheet.flatten(imageStyle);

    let placeholder = null;
    if (!isLoaded && loadedBefore) {
        placeholder = <img src={loadedBefore} alt="" data-testid="imagekit-loaded-before" style={{ ...FILL, ...style }} />;
    } else if (!isLoaded && placeholderUri) {
        placeholder = <BlurPlaceholder uri={placeholderUri} borderRadius={style?.borderRadius} />;
    }

    return (
        <>
            {placeholder}
            <Image
                {...imageKit}
                ref={showWhenComplete}
                alt=""
                loading={loading}
                fetchPriority={fetchPriority}
                onLoad={(event) => onLoaded(event.currentTarget)}
                style={{ ...FILL, ...style, visibility: isLoaded ? 'visible' : 'hidden' }}
            />
        </>
    );
};

// The slot's whole box: the photo is already cut to the slot's shape (its profile's aspect ratio).
const FILL = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' };

export default ImageKitWebImage;
