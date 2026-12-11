import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from 'react-native-paper';

import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage/ImageKitPlaceholderImage';

/**
 * A photo as Paper's `Avatar.Image` draws it (its size, default 64, and circle), loading as every public photo does
 * (owner, 2026-12-04: m3.material.io's mechanism; ImageKitPlaceholderImage, whose place for it shows through Paper's
 * own fill). Paper's avatar takes the photo as its `source` function, the way it draws custom content. A private photo
 * (a document, an ID) takes no `lqipUri`.
 *
 * @param {{uri: string, lqipUri?: string, size?: number, style?: any, testID?: string}} props the rest are the
 *     avatar's own (its accessibility)
 */
const PhotoAvatar = ({ uri, lqipUri, size, style, testID, ...rest }) => (
    <Avatar.Image
        {...rest}
        size={size}
        style={[styles.avatar, style]}
        source={({ size: side }) => (
            <View testID={testID} style={{ width: side, height: side }}>
                <ImageKitPlaceholderImage
                    uri={uri}
                    placeholderUri={lqipUri}
                    style={{ width: side, height: side }}
                    imageStyle={{ borderRadius: side / 2 }}
                />
            </View>
        )}
    />
);

const styles = StyleSheet.create({
    // Paper fills an avatar with `primary`, which would edge the photo.
    avatar: {
        backgroundColor: 'transparent',
    },
});

export default PhotoAvatar;
