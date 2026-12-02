import React, { useState } from 'react';

import { StyleSheet, TouchableOpacity } from 'react-native';
import { IconButton, List, Switch } from '@jmstechnologiesinc/react-native-paper';
import DraggableFlatList, { ScaleDecorator, NestableScrollContainer } from 'react-native-draggable-flatlist';
import { MD3Colors, MD3LightTheme } from '@jmstechnologiesinc/react-native-paper';
import PhotoGalleryMainImage from './PhotoGalleryMainImage';
import PhotoGalleryItem from './PhotoGalleryItem';
import { renderImageSeparator } from './PhotoGallery';
import SegmentedButtonGroup from '../SegmentedButtonGroup/SegmentedButtonGroup';
import { localized } from '../Localization/Localization';
import JMSStyles from '../styles';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

const PHOTO_KINDS = Object.freeze(['item', 'food']);

/**
 * A product photo's options, as the plan stores them (`{ kind, removeBackground }`, owner decisions O3 and O11): a
 * stored path (a photo saved before the options existed) gets the defaults it is shown with today.
 */
const withPhotoOptions = (photo, options) =>
    typeof photo === 'string'
        ? { path: photo, kind: 'item', removeBackground: false, ...options }
        : { kind: 'item', removeBackground: false, ...photo, ...options };

const photoKey = (item) => (typeof item === 'string' ? item : item?.fileName ?? item?.path ?? item?.uri);

/**
 * An editable gallery: the selected photo in its kind's frame, the photos as thumbnails to reorder (long press and
 * drag) or remove. A product gallery also edits the selected photo's options below it: what it shows (food fills its
 * frame, any other product is shown whole) and whether its background is removed. The frame shows the photo as the
 * customer will see it.
 *
 * @param {{photos: Array<string|object>, onChange: Function, isDisabled?: boolean,
 *     kind?: 'product'|'store'|'vehicle'}} props
 */
const DraggablePhotoGallery = ({ photos, onChange, isDisabled, kind = 'product' }) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const selectedPhoto = photos?.[selectedIndex] ?? photos?.[0];
    const selectedOptions = kind === 'product' && selectedPhoto ? withPhotoOptions(selectedPhoto) : null;

    const renderItem = ({ item, drag, isActive, getIndex }) => {
        const index = getIndex();
        const isSelected = index === selectedIndex;
        return (
            <ScaleDecorator>
                <TouchableOpacity
                    activeOpacity={1}
                    onPress={() => setSelectedIndex(index)}
                    onLongPress={drag}
                    disabled={isActive}
                    style={[isActive ? JMSStyles.activeItem : null, { marginVertical: MD3LightTheme.spacing.x2 }]}
                >
                    <PhotoGalleryItem photo={item} kind={kind} isActive={isSelected || isActive} />
                    <IconButton
                        icon={MATERIAL_ICONS.remove}
                        mode="contained"
                        disabled={isDisabled}
                        iconColor={MD3Colors.error50}
                        onPress={() => onRemove(index)}
                        style={styles.iconPosition}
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

    const onOptionsChange = (options) => {
        const newPhotos = photos.slice();
        newPhotos[photos.indexOf(selectedPhoto)] = withPhotoOptions(selectedPhoto, options);
        onChange(newPhotos);
    };

    return photos?.length > 0 ? (
        <>
            <PhotoGalleryMainImage
                photo={selectedOptions && !selectedPhoto?.uri ? selectedOptions : selectedPhoto}
                kind={kind}
            />
            {selectedOptions ? (
                <>
                    <SegmentedButtonGroup
                        value={selectedOptions.kind}
                        onPress={(value) => onOptionsChange({ kind: value })}
                        data={PHOTO_KINDS.map((value) => ({
                            value,
                            label: localized(value === 'food' ? 'photoKindFood' : 'photoKindItem'),
                            disabled: isDisabled,
                        }))}
                        style={styles.options}
                    />
                    <List.Item
                        title={localized('removeBackground')}
                        description={localized('removeBackgroundDescription')}
                        disabled={isDisabled}
                        onPress={() => onOptionsChange({ removeBackground: !selectedOptions.removeBackground })}
                        right={() => (
                            <Switch
                                value={selectedOptions.removeBackground}
                                disabled={isDisabled}
                                onValueChange={(value) => onOptionsChange({ removeBackground: value })}
                                accessibilityLabel={localized('removeBackground')}
                            />
                        )}
                    />
                </>
            ) : null}
            <NestableScrollContainer>
                <DraggableFlatList
                    horizontal
                    data={photos}
                    onDragEnd={onDragEnd}
                    keyExtractor={photoKey}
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
        right: -MD3LightTheme.spacing.x1,
        bottom: 0,
        margin: 0,
    },
    options: {
        marginTop: MD3LightTheme.spacing.x2,
    },
});

export default DraggablePhotoGallery;
