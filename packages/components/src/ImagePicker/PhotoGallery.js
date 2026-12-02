import React, { useState } from 'react';
import ImagePicker from './ImagePickerAvatar';
import { localized } from '../Localization/Localization';
import DraggablePhotoGallery from '../PhotoGallery/DraggablePhotoGallery';
import ScreenWrapper from '../ScreenWrapper';
import { HelperText } from '@jmstechnologiesinc/react-native-paper';
import { PHOTO_CAPTURE_OPTIONS, PHOTO_MIN_SIDE, isPhotoLargeEnough } from './ImagePickerAPI';

/**
 * An editable photo gallery with a button to add photos. A photo smaller than the server takes (PHOTO_MIN_SIDE) is not
 * added: the requirement shows as an error instead, before anything is uploaded.
 *
 * @param {{photos: Array<string|object>, onChange: Function, isDisabled?: boolean,
 *     kind?: 'product'|'store'|'vehicle'}} props
 */
const PhotoGallery = ({ photos, onChange, isDisabled, kind = 'product' }) => {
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
                    onChange(photos ? [...photos, photo] : [photo]);
                }}
            />

            <HelperText padding="none" type={isTooSmall ? 'error' : 'info'}>
                {localized('itemPhotoRequirements')}
            </HelperText>
            <HelperText padding="none">{localized('photoGalleryRearrange')}</HelperText>
        </ScreenWrapper.Section>
    );
};

export default PhotoGallery;
