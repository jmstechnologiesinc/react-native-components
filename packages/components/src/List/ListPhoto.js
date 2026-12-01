import React from 'react';
import { StyleSheet } from 'react-native';

import ImageBlurLoading from '@jmstechnologiesinc/react-native-image-blur-loading';

import { IMAGE_SIZE } from '../utils';

/**
 * A list row's leading photo (a `List.Item` `left`), its low-quality placeholder blurred until the photo loads: Paper's
 * `List.Image` draws a plain `Image` with no placeholder. Drawn at `IMAGE_SIZE.listPhoto`, the size the rows' ImageKit
 * thumbnails are cut to (`imageKitListImage`).
 *
 * @param {{uri: string, lqipUri?: string, style?: any}} props `style` is the row's (`List.Item` passes its margins)
 */
const ListPhoto = ({ uri, lqipUri, style }) => (
    <ImageBlurLoading
        thumbnailSource={{ uri: lqipUri }}
        source={{ uri }}
        fastImage={true}
        style={[style, styles.photo]}
        testID="list-image"
    />
);

const styles = StyleSheet.create({
    photo: {
        width: IMAGE_SIZE.listPhoto,
        height: IMAGE_SIZE.listPhoto,
    },
});

export default ListPhoto;
