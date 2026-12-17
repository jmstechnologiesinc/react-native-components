import React, { useState } from 'react';
import ImagePicker from './ImagePickerAvatar';
import { localized } from '../Localization/Localization';
import DraggablePhotoGallery, { withPhotoOptions } from '../PhotoGallery/DraggablePhotoGallery';
import ScreenWrapper from '../ScreenWrapper';
import { HelperText } from 'react-native-paper';
import { PHOTO_CAPTURE_OPTIONS, PHOTO_MIN_SIDE, isPhotoLargeEnough } from './ImagePickerAPI';

/**
 * An editable photo gallery with a button to add photos. A photo smaller than the server takes (PHOTO_MIN_SIDE) is not
 * added: the requirement shows as an error instead, before anything is uploaded.
 *
 * A product photo is added with its options already set, as the product save requires them (`{ kind,
 * removeBackground }`): `defaultPhotoKind` until the partner changes it (food for a restaurant, owner 2026-12-03), its
 * background kept.
 *
 * @param {{photos: Array<string|object>, onChange: Function, isDisabled?: boolean,
 *     kind?: 'product'|'store'|'vehicle', defaultPhotoKind?: 'item'|'food'}} props
 */
const PhotoGallery = ({ photos, onChange, isDisabled, kind = 'product', defaultPhotoKind = 'item' }) => {
    const [isTooSmall, setIsTooSmall] = useState(false);

    return (
        <ScreenWrapper.Section title={localized('photos')}>
            <DraggablePhotoGallery photos={photos} onChange={onChange} isDisabled={isDisabled} kind={kind} />
            <ImagePicker
                variant="button"
                title={localized('add')}
                isDisabled={isDisabled}
                withPaddingHorizontal={false}
                captureOptions={PHOTO_CAPTURE_OPTIONS}
                onChange={(photo) => {
                    const isLargeEnough = isPhotoLargeEnough(photo, PHOTO_MIN_SIDE.photo);
                    setIsTooSmall(!isLargeEnough);
                    if (!isLargeEnough) return;
                    const added = kind === 'product' ? withPhotoOptions(photo, { kind: defaultPhotoKind }) : photo;
                    onChange(photos ? [...photos, added] : [added]);
                }}
            />

            {/* One supporting text for the gallery (MD3 text field: one supporting text under a control): what a
                photo must be, then how to reorder, as one paragraph; an error when the photo picked was too small. */}
            <HelperText padding="none" type={isTooSmall ? 'error' : 'info'}>
                {`${localized('itemPhotoRequirements')} ${localized('photoGalleryRearrange')}`}
            </HelperText>
        </ScreenWrapper.Section>
    );
};

export default PhotoGallery;
