import React, { useState } from 'react';

import { View, FlatList } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { appTheme } from '../Theme/appTheme';
import ScreenWrapperContainer from '../ScreenWrapper/ScreenWrapperContainer';
import PhotoGalleryFrame from './PhotoGalleryFrame';
import PhotoGalleryItem from './PhotoGalleryItem';
import { localized } from '../Localization/Localization';
import { IMAGE_SIZE, imageKitListImage } from '../utils';

export const renderImageSeparator = () => (
    <View
        style={{
            marginRight: appTheme.spacing.x2,
            height: '100%',
        }}
    />
);

/**
 * A gallery: its selected photo in its frame (PhotoGalleryFrame, in its `kind`'s shape: a product's, the default, a
 * store's or a vehicle's; utils GALLERY_ASPECT_RATIO) and, with more than one photo, their thumbnails to pick from, cut
 * the way that kind cuts thumbnails. It is an MD3 hero carousel item
 * (m3.material.io/components/carousel/specs): 8 dp above and below, and the screen's side margin as every container
 * has it (ScreenWrapperContainer: 16 dp, none inside a Layout `Body`, which owns the margin), so it lines up with the
 * page's other content. `frameStyle` and `actions` are the frame's own (PhotoGalleryFrame's `style` and `children`).
 * `accessibilityLabel` names the main photo (the product's or the store's name, REV 3 §5); without it, it is decorative.
 *
 * A missing photo (a store without one: `[undefined]`) is not drawn, so a gallery without photos draws nothing.
 */
const PhotoGallery = ({ photos, showNav = true, kind = 'product', frameStyle, actions, styles, accessibilityLabel }) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const shown = photos?.filter(Boolean) ?? [];
    const selected = selectedIndex < shown.length ? selectedIndex : 0;

    const renderItem = ({ item, index }) => (
        <TouchableRipple
            style={{ marginVertical: appTheme.spacing.x2 }}
            onPress={() => setSelectedIndex(index)}
            accessibilityRole="button"
            accessibilityLabel={localized('global.photoOf', { index: index + 1, count: shown.length })}
            accessibilityState={{ selected: selected === index }}
        >
            <PhotoGalleryItem
                isActive={selected === index}
                uri={item?.uri ?? imageKitListImage(item, IMAGE_SIZE.galleryThumbnail, kind)}
            />
        </TouchableRipple>
    );

    return shown.length > 0 ? (
        <ScreenWrapperContainer paddingTop={appTheme.spacing.x2} paddingBottom={appTheme.spacing.x2} style={styles}>
            <PhotoGalleryFrame
                photo={shown[selected]}
                kind={kind}
                style={frameStyle}
                accessibilityLabel={accessibilityLabel}
            >
                {actions}
            </PhotoGalleryFrame>
            {showNav && shown.length > 1 && (
                <FlatList
                    data={shown}
                    horizontal
                    ItemSeparatorComponent={renderImageSeparator}
                    renderItem={renderItem}
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(_, index) => `photo-gallery-${index}`}
                />
            )}
        </ScreenWrapperContainer>
    ) : null;
};

export default PhotoGallery;
