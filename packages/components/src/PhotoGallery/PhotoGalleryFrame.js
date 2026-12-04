import React, { useCallback, useState } from 'react';

import { StyleSheet, View } from 'react-native';

import { useWindowSizeClass } from '../Layout/useWindowSizeClass';
import { appTheme } from '../Theme/appTheme';
import { galleryAspectRatio, imageKitGallerySource } from '../utils';
import PhotoGalleryMainImage from './PhotoGalleryMainImage';

/**
 * A gallery's main photo in its frame (owner, 2026-12-02), the same for the customer's gallery and the store's own,
 * editable one (DraggablePhotoGallery), so a store sees its photo cropped as its customers do. The frame is an MD3
 * carousel item (m3.material.io/components/carousel/specs): its kind's shape for the window's size class (utils
 * galleryAspectRatio: a store's widens to 2:1 from a medium window up), an
 * extra-large 28 dp corner (roundness × 7, as Layout/metrics' bottom sheet), and the photo cut to it the way its kind
 * cuts photos (imageKitGalleryImage), at the frame's own width, measured. Until the frame is measured it keeps its
 * shape empty, so the photo is fetched once, at its size. A hidden frame measures 0 (a pane kept mounted while another
 * shows, a screen under the one pushed over it): it keeps the width it had, and its photo.
 *
 * A photo just picked (`{ uri }`, not uploaded yet) shows as it is, fitted the way its kind will be once uploaded.
 *
 * `style` restyles the frame (a kind's own corner, border and surface: ProductView's); `children` are drawn over the
 * photo, filling the frame (its actions). `accessibilityLabel` names the photo; without it, it is decorative.
 * `priority` loads the photo at once and first (PhotoGalleryMainImage): the page's main photo.
 *
 * @param {{photo: string|object, kind?: 'product'|'store'|'vehicle', style?: any, children?: React.ReactNode,
 *     accessibilityLabel?: string, priority?: boolean}} props
 */
const PhotoGalleryFrame = ({ photo, kind = 'product', style, children, accessibilityLabel, priority }) => {
    const [width, setWidth] = useState(null);
    const onLayout = useCallback((event) => {
        const measured = event.nativeEvent.layout.width;
        if (measured > 0) setWidth(measured);
    }, []);
    const { sizeClass } = useWindowSizeClass();
    const aspectRatio = galleryAspectRatio(kind, sizeClass);
    const isPicked = Boolean(photo?.uri);
    const source = isPicked
        ? { uri: photo.uri }
        : width
        ? imageKitGallerySource(photo, width, kind, aspectRatio)
        : undefined;

    return (
        <View style={[styles.frame, { aspectRatio }, style]} onLayout={onLayout} testID="photo-gallery-band">
            {width ? (
                // One image per photo (react.dev «Resetting state with a key»): a frame showing another photo (the
                // next product in a reused pane) draws its own, so the browser does not keep painting the previous
                // photo over the placeholder until the new one loads (owner, 2026-12-04). Keyed by the photo's path,
                // not its URL, so a resized frame keeps its photo on screen while the new size loads.
                <PhotoGalleryMainImage
                    key={source?.imageKit?.src ?? source?.uri}
                    uri={source?.uri}
                    lqipUri={source?.lqipUri}
                    imageKit={source?.imageKit}
                    resizeMode={isPicked && kind === 'product' && photo.kind !== 'food' ? 'contain' : 'cover'}
                    style={{ height: width / aspectRatio }}
                    accessibilityLabel={accessibilityLabel}
                    priority={priority}
                />
            ) : null}
            {children ? <View style={StyleSheet.absoluteFill}>{children}</View> : null}
        </View>
    );
};

const styles = StyleSheet.create({
    frame: { borderRadius: appTheme.roundness * 7, overflow: 'hidden' },
});

export default PhotoGalleryFrame;
