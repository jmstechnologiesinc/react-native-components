import React, { useState } from 'react';
import ImagePicker from './ImagePickerAvatar';
import { localized } from '../Localization/Localization';
import DraggablePhotoGallery, { withPhotoOptions } from '../PhotoGallery/DraggablePhotoGallery';
import ScreenWrapper from '../ScreenWrapper';
import { FieldSupportingText } from '../Form/FormField';
import {
    PHOTO_CAPTURE_OPTIONS,
    PHOTO_MIN_SIDE,
    isFileReadable,
    isPhotoLargeEnough,
    isPhotoSmallEnough,
} from './ImagePickerAPI';

/**
 * An editable photo gallery with a button to add photos. A photo the server would refuse is not added: smaller than it
 * takes (PHOTO_MIN_SIDE), or heavier (PHOTO_MAX_BYTES, daxir-qa #154). The requirement, which says both («up to 10 MB,
 * at least 800 pixels»), shows as an error instead, before anything is uploaded. Nor is a file that cannot be opened
 * (daxir-qa #498), whose error is the host's `photoUnreadable`.
 *
 * A product photo is added with its options already set, as the product save requires them (`{ kind,
 * removeBackground }`): `defaultPhotoKind` until the partner changes it (food for a restaurant, owner 2026-12-03), its
 * background kept.
 *
 * @param {{photos: Array<string|object>, onChange: Function, isDisabled?: boolean,
 *     kind?: 'product'|'store'|'vehicle', defaultPhotoKind?: 'item'|'food'}} props
 */
const PhotoGallery = ({
    photos,
    onChange,
    isDisabled,
    kind = 'product',
    defaultPhotoKind = 'item',
    highlighted = false,
}) => {
    // Why the photo just picked was not added, or null.
    const [refusal, setRefusal] = useState(null);
    const requirements = `${localized('itemPhotoRequirements')}. ${localized('photoGalleryRearrange')}`;
    const refusalOf = (photo) => {
        if (!isFileReadable(photo)) return localized('photoUnreadable');
        return isPhotoLargeEnough(photo, PHOTO_MIN_SIDE.photo) && isPhotoSmallEnough(photo) ? null : requirements;
    };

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
                    const refused = refusalOf(photo);
                    setRefusal(refused);
                    if (refused) return;
                    const added = kind === 'product' ? withPhotoOptions(photo, { kind: defaultPhotoKind }) : photo;
                    onChange(photos ? [...photos, added] : [added]);
                }}
            />

            {/* One supporting text for the gallery (MD3 text field: one supporting text under a control): what a
                photo must be, then how to reorder, as one paragraph, «Changed» first when they are (`highlighted`); an
                error when the photo picked was refused. */}
            <FieldSupportingText helper={requirements} highlighted={highlighted} error={refusal} />
        </ScreenWrapper.Section>
    );
};

export default PhotoGallery;
