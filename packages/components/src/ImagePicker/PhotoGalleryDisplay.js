import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { HelperText } from 'react-native-paper';

import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage/ImageKitPlaceholderImage';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import { ChangedHelperText } from '../Form/FormField';
import { appTheme, useAppTheme } from '../Theme/appTheme';

/**
 * The photos of a gallery, display only (C-35): the web-safe counterpart of
 * `ImagePicker.PhotoGallery`, which reorders and adds photos through native
 * modules. `photoUrls` are RESOLVED URIs — the host builds them (ImageKit,
 * signed URLs, …); this component never rewrites one. A horizontal strip,
 * each photo labelled «Photo i of n» for a screen reader, and an empty line
 * when there are none. `placeholderUrls`, resolved by the host too (utils'
 * imageKitListImagelqip), are the public photos' 40 px copies, index by index:
 * each photo loads as every public photo (ImageKitPlaceholderImage; owner,
 * 2026-12-04), `secondaryContainer` until it arrives.
 */
const PhotoGalleryDisplay = ({
    photoUrls,
    placeholderUrls = [],
    title = localized('photos'),
    emptyLabel = localized('global.noPhotos'),
    highlighted = false,
    size = appTheme.spacing.x20,
    testID = 'photo-gallery',
}) => {
    const theme = useAppTheme();
    // Each photo with its own placeholder: the empty ones are dropped from both lists alike.
    const photos = Array.isArray(photoUrls)
        ? photoUrls.map((uri, index) => ({ uri, lqipUri: placeholderUrls[index] })).filter(({ uri }) => Boolean(uri))
        : [];

    return (
        <ScreenWrapper.Section title={title}>
            {photos.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} testID={testID}>
                    {photos.map(({ uri, lqipUri }, index) => (
                        <View
                            key={`${uri}.${index}`}
                            accessible
                            accessibilityRole="image"
                            accessibilityLabel={localized('global.photoOf', { index: index + 1, count: photos.length })}
                            testID={`${testID}.photo.${index}`}
                            style={[
                                styles.photo,
                                {
                                    width: size,
                                    height: size,
                                    borderRadius: theme.roundness,
                                    backgroundColor: theme.colors.secondaryContainer,
                                },
                                index === photos.length - 1 && styles.last,
                            ]}
                        >
                            <ImageKitPlaceholderImage
                                uri={uri}
                                placeholderUri={lqipUri}
                                style={StyleSheet.absoluteFill}
                                imageStyle={{ borderRadius: theme.roundness }}
                            />
                        </View>
                    ))}
                </ScrollView>
            ) : (
                <View testID={`${testID}.empty`}>
                    <HelperText type="info" padding="none">
                        {emptyLabel}
                    </HelperText>
                </View>
            )}
            <ChangedHelperText visible={highlighted} />
        </ScreenWrapper.Section>
    );
};

const styles = StyleSheet.create({
    photo: {
        marginRight: appTheme.spacing.x2,
    },
    last: {
        marginRight: 0,
    },
});

export default PhotoGalleryDisplay;
