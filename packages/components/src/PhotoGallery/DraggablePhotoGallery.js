import React, { useState } from 'react';

import { StyleSheet, TouchableOpacity } from 'react-native';
import { IconButton } from 'react-native-paper';
import DraggableFlatList, { ScaleDecorator, NestableScrollContainer } from 'react-native-draggable-flatlist';
import { MD3Colors } from 'react-native-paper';
import { appTheme } from '../Theme/appTheme';
import { localized } from '../Localization/Localization';
import { IMAGE_SIZE, imageKitListImage } from '../utils';
import PhotoGalleryFrame from './PhotoGalleryFrame';
import PhotoGalleryItem from './PhotoGalleryItem';
import { renderImageSeparator } from './PhotoGallery';
import JMSStyles from '../styles';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

const DraggablePhotoGallery = ({ photos, aspectRatio, onChange, isDisabled }) => {
    const [selectedIndex, setSelectedIndex] = useState(0);

    const renderItem = ({ item, drag, isActive, getIndex }) => {
        const index = getIndex();
        const isSelected = index === selectedIndex;
        const position = { index: index + 1, count: photos.length };
        return (
            <ScaleDecorator>
                <TouchableOpacity
                    activeOpacity={1}
                    onPress={() => setSelectedIndex(index)}
                    onLongPress={drag}
                    disabled={isActive}
                    style={[isActive ? JMSStyles.activeItem : null, { marginVertical: appTheme.spacing.x2 }]}
                    accessibilityRole="button"
                    accessibilityLabel={localized('global.photoOf', position)}
                    accessibilityState={{ selected: isSelected }}
                >
                    {/* Room for the remove button's touch target on the photo (IMAGE_SIZE.editableThumbnail). A photo
                        just picked (`{ uri }`) is shown as it is. */}
                    <PhotoGalleryItem
                        isActive={isSelected || isActive}
                        size={IMAGE_SIZE.editableThumbnail}
                        uri={item?.uri ?? imageKitListImage(item, IMAGE_SIZE.editableThumbnail)}
                    />
                    <IconButton
                        icon={MATERIAL_ICONS.remove}
                        mode="contained"
                        disabled={isDisabled}
                        iconColor={MD3Colors.error50}
                        onPress={() => onRemove(index)}
                        style={styles.iconPosition}
                        accessibilityLabel={localized('global.removePhotoOf', position)}
                    />
                </TouchableOpacity>
            </ScaleDecorator>
        );
    };

    const onRemove = (index) => {
        setSelectedIndex(0);

        let newPhotos = photos.slice();
        newPhotos.splice(index, 1);
        onChange(newPhotos);
    };

    const onDragEnd = ({ data: newData }) => {
        setSelectedIndex(0);
        onChange(newData);
    };

    // The selected photo in the frame the customer's gallery shows it in (`aspectRatio`, one of utils' ASPECT_RATIO),
    // aligned with the form it sits in.
    return photos?.length > 0 ? (
        <>
            <PhotoGalleryFrame photo={photos[selectedIndex]} aspectRatio={aspectRatio} />
            <NestableScrollContainer>
                <DraggableFlatList
                    horizontal
                    data={photos}
                    onDragEnd={onDragEnd}
                    keyExtractor={(item) => (item.fileName ? item.fileName : item)}
                    renderItem={renderItem}
                    ItemSeparatorComponent={renderImageSeparator}
                    showsHorizontalScrollIndicator={false}
                />
            </NestableScrollContainer>
        </>
    ) : null;
};

const styles = StyleSheet.create({
    iconPosition: {
        position: 'absolute',
        right: -appTheme.spacing.x1,
        bottom: 0,
        margin: 0,
    },
});

export default DraggablePhotoGallery;
