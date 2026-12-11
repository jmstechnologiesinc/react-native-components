import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage/ImageKitPlaceholderImage';
import { useAvailableWidth } from '../Layout/LayoutContext';
import { useAppTheme } from '../Theme/appTheme';
import { imageKitLandingSource } from '../utils';
import { MEDIA_ASPECT_RATIO, useLandingLayout } from './landingLayout';

/**
 * A photograph from the host's media, laid out as Paper's Card.Cover lays out a card's media: a frame with no width of
 * its own, the image filling it, never stretched. MD3's large shape. Decorative: the words beside it say what it shows.
 * One in ImageKit, `{path}`, is cut to the frame there and loads as every photo in the library (owner, 2026-12-11;
 * ImageKitPlaceholderImage, over `secondaryContainer`); a bundled one, `{source}`, is cropped around its centre.
 * - By default the frame is stretched across whatever holds it and takes its height from its `aspectRatio` (the
 *   library's 16:9 media frame, MEDIA_ASPECT_RATIO, by default): it spans 100 % of its pane and scales with the
 *   window, as a card's cover scales with its card.
 * - With `fill` the frame covers what holds it, its width and its height (a pane its row stretches): `aspectRatio` is
 *   then the shape a photograph in ImageKit is cut to (`{width, height}`).
 * - `priority`: the page's main photo, loaded at once and first (PhotoGalleryMainImage).
 *
 * @param {{photo: {path: string} | {source: object}, aspectRatio?: number | {width: number, height: number},
 *     fill?: boolean, priority?: boolean}} props
 */
const Photo = ({ photo, aspectRatio = MEDIA_ASPECT_RATIO, fill = false, priority = false }) => {
    const theme = useAppTheme();
    const layout = useLandingLayout();
    const width = useAvailableWidth();
    const frame = [styles.frame, fill ? styles.fill : { aspectRatio }, { borderRadius: layout.mediaRadius }];
    if (!photo.path) {
        return (
            <View style={frame}>
                <Image source={photo.source} resizeMode="cover" accessible={false} style={styles.image} />
            </View>
        );
    }
    const { uri, lqipUri, imageKit } = imageKitLandingSource(photo, width, aspectRatio) ?? {};
    return (
        <View style={[frame, { backgroundColor: theme.colors.secondaryContainer }]}>
            <ImageKitPlaceholderImage
                uri={uri}
                placeholderUri={lqipUri}
                imageKit={imageKit}
                loading={priority ? 'eager' : undefined}
                fetchPriority={priority ? 'high' : undefined}
                style={styles.image}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    frame: {
        overflow: 'hidden',
    },
    fill: {
        flex: 1,
    },
    // The frame's whole size, given outright: a bundled image carries its file's own size, which react-native-web
    // would otherwise draw it at (wider than its frame, cut by it).
    image: {
        width: '100%',
        height: '100%',
    },
});

export default Photo;
