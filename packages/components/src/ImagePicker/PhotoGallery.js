import React from 'react';
import ImagePicker from './ImagePickerAvatar';
import { localized } from '../Localization/Localization';
import DraggablePhotoGallery from '../PhotoGallery/DraggablePhotoGallery';
import ScreenWrapper from '../ScreenWrapper';
import { HelperText } from 'react-native-paper';

// `aspectRatio`: the frame the customer's gallery shows these photos in (one of utils' ASPECT_RATIO).
const PhotoGallery = ({ photos, aspectRatio, onChange, isDisabled }) => (
    <ScreenWrapper.Section title={localized('photos')}>
        <DraggablePhotoGallery photos={photos} aspectRatio={aspectRatio} onChange={onChange} isDisabled={isDisabled} />
        <ImagePicker
            variant="button"
            title={localized('add')}
            isDisabled={isDisabled}
            withPaddingHorizontal={false}
            onChange={(photo) => {
                const newPhotos = photos ? [...photos, photo] : [photo];
                onChange(newPhotos);
            }}
        />

        <HelperText padding="none">{localized('itemPhotoRequirements')}</HelperText>
        <HelperText padding="none">{localized('photoGalleryRearrange')}</HelperText>
    </ScreenWrapper.Section>
);

export default PhotoGallery;
