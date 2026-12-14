import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { TouchableRipple, List } from 'react-native-paper';

import ActionSheet from 'react-native-actions-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ListItem from '../List/ListItem';
import ListSection from '../List/ListSection';
import ContainerAvatar from '../ContainerAvatar/ContainerAvatar';
import PhotoAvatar from '../PhotoAvatar/PhotoAvatar';
import ImagePickerAPI from './ImagePickerAPI';
import { localized } from '../Localization/Localization';
import { IMAGE_SIZE } from '../utils';

import ScreenWrapper from '../ScreenWrapper';
import ButtonWrapper from '../ButtonWrapper/ButtonWrapper';
import { Platform } from 'react-native';

export const IMAGE_PICKER_ACTIONS = {
    launchCamera: 'launchCamera',
    launchImageLibrary: 'launchImageLibrary',
    pickPdf: 'pickPdf',
    removeImage: 'removeImage',
    cancel: 'cancel',
};

/**
 * The photo picker: a camera / library / cancel sheet, opened by an avatar (`variant="avatar"`), by a text button
 * (`variant="button"`), or, with `variant="sheet"`, by the caller's own control through the ref's `show()` — so a
 * caller can put a Paper `Button` straight inside its own container (a `Card.Actions` styles only its direct children).
 * `isLoading` is the button's upload on its way: the wait in that button (ButtonWrapper; owner, 2026-12-06).
 * Where the sheet would offer a single choice (the web, which has no camera option, without extra `options`), opening
 * it takes that choice instead. `onChange(asset)` gets each photo picked; a pick cancelled or refused calls nothing.
 * `captureOptions` (react-native-image-picker's options, e.g. a maximum size) are laid over the picker's defaults.
 * `photoLqip`, a public photo's 40 px copy (utils' `*Lqip` helpers), makes the avatar load as every public photo
 * (PhotoAvatar; owner 2026-12-04); a private one (a document, an ID) takes none and stays Paper's plain avatar.
 * With `pdf`, the same sheet offers «Upload PDF» (canon §9.8.1 step 1, owner 2026-11-18: where the server says the
 * document takes one, `capture.pdf`): the PDF, chosen inside the app on the phone and on the web, reaches the same
 * `onChange(asset)` (./pickPdf.js; `type` is `application/pdf`).
 */
const Avatar = forwardRef(function Avatar(
    {
        photo,
        photoLqip,
        onChange,
        onRemove,
        title,
        variant = 'avatar',
        icon = 'account',
        size = IMAGE_SIZE.avatar,
        options = [],
        isDisabled,
        isLoading = false,
        captureOptions,
        pdf = false,
    },
    ref
) {
    const imagePickerRef = useRef();
    const actionSheetRef = useRef();
    const launching = useRef(false);

    const insets = useSafeAreaInsets();

    useEffect(() => {
        imagePickerRef.current = new ImagePickerAPI({
            titlePermissionCamera: localized('cameraPermissionDenied'),
            titlePermissionPhotos: localized('allowAccessToPhotos'),
            descriptionPermissionCamera: localized('enableCameraPermission'),
            descriptionPermissionPhotos: localized('enablePhotosPermission'),
            cancelPermission: localized('global.cancel'),
            settingPermission: localized('goToSettings'),
            titleFailure: localized('global.somethingWentWrong'),
            descriptionFailure: localized('global.tryAgainLater'),
            closeFailure: localized('global.close'),
        });
    }, []);

    // The sheet stays open after a pick cancelled or refused, so another source can be chosen. The pick ends after the
    // picker's own screen closes, by when the caller may have taken this sheet away.
    const launch = async (pick) => {
        launching.current = true;
        try {
            const asset = await pick();
            if (asset) {
                onChange(asset);
                actionSheetRef.current?.hide();
            }
        } finally {
            launching.current = false;
        }
    };

    const onActionDone = (value) => {
        // A tap while the picker is still opening would launch it a second time.
        if (launching.current) return;
        if (value === IMAGE_PICKER_ACTIONS.launchCamera) {
            launch(() => imagePickerRef.current.takePhoto(captureOptions));
        } else if (value === IMAGE_PICKER_ACTIONS.launchImageLibrary) {
            launch(() => imagePickerRef.current.chooseFromLibrary(captureOptions));
        } else if (value === IMAGE_PICKER_ACTIONS.pickPdf) {
            launch(() => imagePickerRef.current.choosePdf());
        } else if (value === IMAGE_PICKER_ACTIONS.removeImage) {
            onRemove();
            actionSheetRef.current.hide();
        } else if (value === IMAGE_PICKER_ACTIONS.cancel) {
            actionSheetRef.current.hide();
        }
    };

    const OPTIONS = [
        ...(Platform.OS !== 'web'
            ? [
                  {
                      title: localized('takePhoto'),
                      value: IMAGE_PICKER_ACTIONS.launchCamera,
                      icon: 'camera',
                  },
              ]
            : []),
        {
            title: localized('chooseFromLibrary'),
            value: IMAGE_PICKER_ACTIONS.launchImageLibrary,
            icon: 'folder-image',
        },
        ...(pdf
            ? [
                  {
                      title: localized('uploadPdf'),
                      value: IMAGE_PICKER_ACTIONS.pickPdf,
                      icon: 'file-pdf-box',
                  },
              ]
            : []),
        ...options,
        { title: localized('cancel'), value: IMAGE_PICKER_ACTIONS.cancel, icon: 'cancel' },
    ];
    const choices = OPTIONS.filter(({ value }) => value !== IMAGE_PICKER_ACTIONS.cancel);

    const showActionSheet = () => {
        if (choices.length === 1) onActionDone(choices[0].value);
        else actionSheetRef.current.show();
    };

    // Recreated on every render: `show()` may launch the picker itself, and must hand the photo to the current
    // `onChange`, not the first render's.
    useImperativeHandle(ref, () => ({ show: showActionSheet }));

    // What opens the sheet: the avatar, the text button, or nothing of its own (`sheet`: the caller's control, `show()`).
    let trigger = null;
    if (variant === 'avatar') {
        trigger = (
            <ScreenWrapper.Section style={{ flexDirection: 'row', justifyContent: 'center' }}>
                {/* Paper's own ripple; an image-only button names its action (Material Web icon-button.md). */}
                <TouchableRipple
                    onPress={isDisabled ? null : showActionSheet}
                    disabled={isDisabled}
                    accessibilityRole="button"
                    accessibilityLabel={localized('global.changePhoto')}
                >
                    {/* A photo just picked has no LQIP yet: PhotoAvatar draws it without one. */}
                    {photo ? (
                        <PhotoAvatar uri={photo} lqipUri={photoLqip || undefined} size={size} />
                    ) : (
                        <ContainerAvatar icon={icon} size={size} />
                    )}
                </TouchableRipple>
            </ScreenWrapper.Section>
        );
    } else if (variant !== 'sheet') {
        trigger = (
            <ButtonWrapper
                title={title}
                isDisabled={isDisabled}
                isLoading={isLoading}
                onPress={isDisabled || isLoading ? null : showActionSheet}
                style={{ marginLeft: 0 }}
            />
        );
    }

    return (
        <>
            {trigger}

            <ActionSheet
                ref={actionSheetRef}
                statusBarTranslucent={false}
                drawUnderStatusBar={false}
                gestureEnabled
                springOffset={50}
                defaultOverlayOpacity={0.3}
                containerStyle={{
                    paddingBottom: insets.bottom,
                }}
            >
                <ListSection>
                    {OPTIONS.map(({ title, icon, value }, index) => {
                        return (
                            <ListItem
                                key={index}
                                title={title}
                                onPress={() => {
                                    onActionDone(value);
                                }}
                                left={(props) => <List.Icon {...props} icon={icon} />}
                            />
                        );
                    })}
                </ListSection>
            </ActionSheet>
        </>
    );
});

export default Avatar;
