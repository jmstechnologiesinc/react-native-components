import React, { useState } from 'react';

import { View, FlatList } from 'react-native';
import { MD3LightTheme, TouchableRipple } from '@jmstechnologiesinc/react-native-paper';

import PhotoGalleryMainImage from './PhotoGalleryMainImage';
import PhotoGalleryItem from './PhotoGalleryItem';

export const renderImageSeparator = () => (
    <View
        style={{
            marginRight: MD3LightTheme.spacing.x2,
            height: '100%',
        }}
    />
);

/**
 * A gallery's photos: the selected one in its kind's frame, the others as thumbnails to pick it from.
 *
 * @param {{photos: Array<string|object>, showNav?: boolean, kind?: 'product'|'store'|'vehicle', styles?: any}} props
 *     `kind` sets the frame's shape and how photos are cut (utils GALLERY_ASPECT_RATIO): a product's (the default), a
 *     store's or a vehicle's.
 */
const PhotoGallery = ({ photos, showNav = true, kind = 'product', styles }) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const shownPhotos = photos?.filter(Boolean);

    const renderItem = ({ item, index }) => (
        <TouchableRipple style={{ marginVertical: MD3LightTheme.spacing.x2 }} onPress={() => setSelectedIndex(index)}>
            <PhotoGalleryItem photo={item} kind={kind} isActive={selectedIndex === index} />
        </TouchableRipple>
    );

    return shownPhotos?.length > 0 ? (
        <View style={styles}>
            <PhotoGalleryMainImage photo={shownPhotos[selectedIndex] ?? shownPhotos[0]} kind={kind} />
            {showNav && shownPhotos.length > 1 && (
                <FlatList
                    data={shownPhotos}
                    horizontal
                    ItemSeparatorComponent={renderImageSeparator}
                    renderItem={renderItem}
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(_, index) => `photo-gallery-${index}`}
                />
            )}
        </View>
    ) : null;
};

export default PhotoGallery;
