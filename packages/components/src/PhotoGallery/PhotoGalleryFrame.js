import React, { useCallback, useState } from 'react';

import { StyleSheet, View } from 'react-native';

import { appTheme } from '../Theme/appTheme';
import { imageKitFramedSource, isPublicUrl } from '../utils';
import PhotoGalleryMainImage from './PhotoGalleryMainImage';

/**
 * A gallery's main photo in its frame (owner, 2026-12-02), the same for the customer's gallery and the store's own,
 * editable one (DraggablePhotoGallery), so a store sees its photo cropped as its customers do. The frame is an MD3
 * carousel item (m3.material.io/components/carousel/specs): its `aspectRatio` (one of utils' ASPECT_RATIO), an
 * extra-large 28 dp corner (roundness × 7, as Layout/metrics' bottom sheet), and the photo cropped to it at the frame's
 * own width, measured (imageKitFramedImage). Until the frame is measured it keeps its shape empty, so the photo is
 * fetched once, at its size. A hidden frame measures 0 (a pane kept mounted while another shows, a screen under the
 * one pushed over it): it keeps the width it had, and its photo.
 *
 * A photo not in ImageKit (a public URL, or one just picked: `{ uri }`) is shown as it is, filling the frame.
 *
 * `style` restyles the frame (a kind's own corner, border and surface: ProductView's); `children` are drawn over the
 * photo, filling the frame (its actions). `accessibilityLabel` names the photo; without it, it is decorative.
 *
 * @param {{photo: string|{uri: string}, aspectRatio: {width: number, height: number}, style?: any,
 *     children?: React.ReactNode, accessibilityLabel?: string}} props
 */
const PhotoGalleryFrame = ({ photo, aspectRatio, style, children, accessibilityLabel }) => {
    const [width, setWidth] = useState(null);
    const onLayout = useCallback((event) => {
        const measured = event.nativeEvent.layout.width;
        if (measured > 0) setWidth(measured);
    }, []);
    const asIs = isPublicUrl(photo) ? photo : photo?.uri;
    const source = asIs ? { uri: asIs } : width ? imageKitFramedSource(photo, width, aspectRatio) : undefined;

    return (
        <View
            style={[styles.frame, { aspectRatio: aspectRatio.width / aspectRatio.height }, style]}
            onLayout={onLayout}
            testID="photo-gallery-band"
        >
            {width ? (
                <PhotoGalleryMainImage
                    uri={source?.uri}
                    lqipUri={source?.lqipUri}
                    imageKit={source?.imageKit}
                    style={{ height: (width * aspectRatio.height) / aspectRatio.width }}
                    accessibilityLabel={accessibilityLabel}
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
