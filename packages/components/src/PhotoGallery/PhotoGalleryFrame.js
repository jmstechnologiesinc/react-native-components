import React from 'react';

import { StyleSheet, View } from 'react-native';

import { useLayoutWidth } from '../Layout/useLayoutWidth';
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
 * cuts photos (imageKitGalleryImage), at the frame's own width, read before the first paint (Layout `useLayoutWidth`:
 * a host may restyle the padding around it, which the layout does not hand down), so the photo is drawn in the frame
 * that shows the frame, never a frame later (2026-12-05, measured: the store's photo came 2 frames after its page). A
 * hidden frame (a pane kept mounted while another shows, a screen under the one pushed over it) keeps following the
 * width its parents give, and its photo.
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
    const [frameRef, width] = useLayoutWidth();
    const { sizeClass } = useWindowSizeClass();
    const aspectRatio = galleryAspectRatio(kind, sizeClass);
    // The frame's border lies inside its aspect-ratio box, so the photo fills what the border leaves (its height less
    // the border, not the frame's whole height: owner 2026-12-04, the photo overflowed it by the border), with the
    // border's inner corner (CSS Backgrounds 3 §5.3: the padding edge's radius is the border radius less its width).
    // The photo carries that corner itself, its loading placeholder too: a blur layer is not clipped by the frame's
    // rounded corner (Chrome draws it on a layer of its own), so m3.material.io rounds its blur layer as its container.
    const {
        borderRadius = 0,
        borderWidth = 0,
        borderTopWidth = borderWidth,
        borderBottomWidth = borderWidth,
    } = StyleSheet.flatten([styles.frame, style]);
    const isPicked = Boolean(photo?.uri);
    const source = isPicked ? { uri: photo.uri } : imageKitGallerySource(photo, width, kind, aspectRatio);

    return (
        <View ref={frameRef} style={[styles.frame, { aspectRatio }, style]} testID="photo-gallery-band">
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
                    style={{ height: width / aspectRatio - borderTopWidth - borderBottomWidth }}
                    borderRadius={Math.max(0, borderRadius - borderWidth)}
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
