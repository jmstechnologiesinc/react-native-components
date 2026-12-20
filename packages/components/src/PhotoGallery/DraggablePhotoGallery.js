import React, { useState } from 'react';

import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { IconButton, Switch } from 'react-native-paper';
import DraggableFlatList, { ScaleDecorator, NestableScrollContainer } from 'react-native-draggable-flatlist';
import { appTheme } from '../Theme/appTheme';
import { localized } from '../Localization/Localization';
import { IMAGE_SIZE, imageKitListImage, imageKitListImagelqip } from '../utils';
import { Item as JMSItem } from '../List/List';
import SegmentedButtonGroup from '../SegmentedButtonGroup/SegmentedButtonGroup';
import PhotoGalleryFrame from './PhotoGalleryFrame';
import PhotoGalleryItem from './PhotoGalleryItem';
import { renderImageSeparator } from './PhotoGallery';
import JMSStyles from '../styles';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

const PHOTO_KINDS = Object.freeze(['item', 'food']);

/**
 * A product photo's options, as the plan stores them (`{ kind, removeBackground }`, owner decisions O3 and O11): a
 * stored path (a photo saved before the options existed) gets the defaults it is shown with today.
 */
export const withPhotoOptions = (photo, options) =>
    typeof photo === 'string'
        ? { path: photo, kind: 'item', removeBackground: false, ...options }
        : { kind: 'item', removeBackground: false, ...photo, ...options };

const photoKey = (item) => (typeof item === 'string' ? item : item?.fileName ?? item?.path ?? item?.uri);

/**
 * An editable gallery: the selected photo in the frame the customer's gallery shows it in (PhotoGalleryFrame, its
 * `kind`'s shape), the photos as thumbnails to reorder (long press and drag) or remove. A product gallery also edits the
 * selected photo's options below it: what it shows (food fills its frame, any other product is shown whole) and whether
 * its background is removed.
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
        const position = { index: index + 1, count: photos.length };
        return (
            <ScaleDecorator>
                {/* The photo's button and its remove button side by side over the same box, the remove one drawn on
                    the photo: neither holds the other (WHATWG HTML, the `button` element's content model, «no
                    interactive content descendant»; daxir-qa #419). */}
                <View style={[isActive ? JMSStyles.activeItem : null, { marginVertical: appTheme.spacing.x2 }]}>
                    <TouchableOpacity
                        activeOpacity={1}
                        onPress={() => setSelectedIndex(index)}
                        onLongPress={drag}
                        disabled={isActive}
                        accessibilityRole="button"
                        accessibilityLabel={localized('global.photoOf', position)}
                        accessibilityState={{ selected: isSelected }}
                    >
                        {/* Room for the remove button's touch target on the photo (IMAGE_SIZE.editableThumbnail). A
                            photo just picked (`{ uri }`) is shown as it is. */}
                        <PhotoGalleryItem
                            isActive={isSelected || isActive}
                            size={IMAGE_SIZE.editableThumbnail}
                            uri={item?.uri ?? imageKitListImage(item, IMAGE_SIZE.editableThumbnail, kind)}
                            lqipUri={
                                item?.uri ? undefined : imageKitListImagelqip(item, IMAGE_SIZE.editableThumbnail, kind)
                            }
                        />
                    </TouchableOpacity>
                    <IconButton
                        icon={MATERIAL_ICONS.remove}
                        mode="contained"
                        disabled={isDisabled}
                        onPress={() => onRemove(index)}
                        style={styles.iconPosition}
                        accessibilityLabel={localized('global.removePhotoOf', position)}
                    />
                </View>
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
            <PhotoGalleryFrame
                photo={selectedOptions && !selectedPhoto?.uri ? selectedOptions : selectedPhoto}
                kind={kind}
            />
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
                    <JMSItem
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
    options: {
        marginTop: appTheme.spacing.x2,
    },
});

export default DraggablePhotoGallery;
