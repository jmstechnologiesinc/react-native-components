import React from 'react';
import { View } from 'react-native';

import { Avatar } from 'react-native-paper';

import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage/ImageKitPlaceholderImage';
import { useAppTheme } from '../Theme/appTheme';

/**
 * A photo as Paper's `Avatar.Image` draws it (its size, default 64, and circle), loading as every public photo does
 * (owner, 2026-12-04: m3.material.io's mechanism): `secondaryContainer` until it arrives, its 40 px copy blurred behind
 * it (ImageKitPlaceholderImage). Paper's avatar takes the photo as its `source` function, the way it draws custom
 * content. A private photo (a document, an ID) takes no `lqipUri`.
 *
 * @param {{uri: string, lqipUri?: string, size?: number, style?: any, testID?: string}} props the rest are the
 *     avatar's own (its accessibility)
 */
const PhotoAvatar = ({ uri, lqipUri, size, style, testID, ...rest }) => {
    const { colors } = useAppTheme();

    return (
        <Avatar.Image
            {...rest}
            size={size}
            style={[{ backgroundColor: colors.secondaryContainer }, style]}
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
};

export default PhotoAvatar;
