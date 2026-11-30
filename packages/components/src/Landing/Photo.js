import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { MEDIA_ASPECT_RATIO, useLandingLayout } from './landingLayout';

/**
 * A photograph, `{source}` from the host's media, laid out as Paper's Card.Cover lays out a card's media: a frame with
 * no width of its own, the image filling it, cropped around its centre and never stretched. MD3's large shape.
 * Decorative: the words beside it say what it shows.
 * - By default the frame is stretched across whatever holds it and takes its height from its `aspectRatio` (the
 *   library's 16:9 media frame, MEDIA_ASPECT_RATIO, by default): it spans 100 % of its pane and scales with the
 *   window, as a card's cover scales with its card.
 * - With `fill` the frame covers what holds it, its width and its height (a pane its row stretches).
 *
 * @param {{photo: {source: object}, aspectRatio?: number, fill?: boolean}} props
 */
const Photo = ({ photo, aspectRatio = MEDIA_ASPECT_RATIO, fill = false }) => {
    const layout = useLandingLayout();
    return (
        <View style={[styles.frame, fill ? styles.fill : { aspectRatio }, { borderRadius: layout.mediaRadius }]}>
            <Image source={photo.source} resizeMode="cover" accessible={false} style={styles.image} />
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
