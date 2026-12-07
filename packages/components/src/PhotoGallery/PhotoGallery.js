import React, { useState } from 'react';

import { View, FlatList } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { appTheme } from '../Theme/appTheme';
import ScreenWrapperContainer from '../ScreenWrapper/ScreenWrapperContainer';
import PhotoGalleryFrame from './PhotoGalleryFrame';
import PhotoGalleryItem from './PhotoGalleryItem';
import { localized } from '../Localization/Localization';
import { IMAGE_SIZE, imageKitListImage, imageKitListImagelqip } from '../utils';

// A photo's identity: its path (a stored photo, a path or `{ path, … }`), or the file just picked (`{ uri }`).
const photoKeyOf = (photo) => (typeof photo === 'string' ? photo : photo.uri ?? photo.path);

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
 * `priority` loads the main photo at once and first, for the page whose main photo it is (PhotoGalleryMainImage).
 *
 * A missing photo (a store without one: `[undefined]`) is not drawn, so a gallery without photos draws nothing.
 */
const PhotoGallery = ({
    photos,
    showNav = true,
    kind = 'product',
    frameStyle,
    actions,
    styles,
    accessibilityLabel,
    priority,
}) => {
    const shown = photos?.filter(Boolean) ?? [];
    // Another set of photos (the next product in a reused pane) opens on its first photo, not on the last set's
    // choice; the same photos sent again (the product's answer after its row) keep it (react.dev, You Might Not Need
    // an Effect › Adjusting some state when a prop changes; owner, 2026-12-04).
    const photosKey = shown.map(photoKeyOf).join('|');
    const [choice, setChoice] = useState({ photosKey, index: 0 });
    if (choice.photosKey !== photosKey) {
        setChoice({ photosKey, index: 0 });
    }
    const setSelectedIndex = (index) => setChoice({ photosKey, index });
    const selected = choice.photosKey === photosKey && choice.index < shown.length ? choice.index : 0;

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
                lqipUri={item?.uri ? undefined : imageKitListImagelqip(item, IMAGE_SIZE.galleryThumbnail, kind)}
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
                priority={priority}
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
