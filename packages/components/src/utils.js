import { Dimensions, Linking, PixelRatio, Platform } from 'react-native';

import { Config } from './Config';

export const makeLinkingCall = (phoneNumber) => {
    if (Platform.OS === 'android') {
        Linking.openURL(`tel: +${phoneNumber}`);
    } else {
        console.log('Call');
        Linking.openURL(`telprompt:: +${phoneNumber}`);
    }
};

function itemSeparator(index, length) {
    return (index === 0 && length > 1) || index < length - 1;
}

const showActionSheet = (actionSheetRef) => {
    actionSheetRef.current.show();
};

const hideActionSheet = (actionSheetRef) => {
    actionSheetRef.current.hide();
};

const isAVIFSupported = () => {
    if (Platform.OS === 'ios') {
        return Platform.Version >= 16 ? true : false;
    } else if (Platform.OS === 'android') {
        return   false;
    }
    return true;
};

const format = isAVIFSupported() ? 'f-avif' : 'f-jpeg';

function isPublicUrl(url) {
    return url?.includes?.('https://');
}

const imagekitUrl = (photos) => {
    const urlImageKit = `https://ik.imagekit.io/${Config.IMAGEKIT_URL}`;

    if (photos === null || photos === undefined) {
        return null;
    } else if (Array.isArray(photos)) {
        return photos.map((photo) => {
            if (photo?.includes('https://')) {
                return photo;
            } else {
                return `${urlImageKit}/${photo}`;
            }
        });
    } else if (photos.includes?.('https://')) {
        return photos;
    } else {
        return `${urlImageKit}/${photos}`;
    }
};

/**
 * The dp sizes the product's photos are drawn at, and fetched at from ImageKit (`dpr` multiplies them by the
 * device's pixel ratio): one source for the transform and the component that shows it.
 */
const IMAGE_SIZE = Object.freeze({
    /** A list row's leading photo (ListPhoto, PhotoGalleryItem). */
    listPhoto: 76,
    /** A profile avatar (ImagePickerAvatar). */
    avatar: 150,
    /** A gallery's main photo band (PhotoGalleryMainImage). */
    galleryMain: 195,
});

function imageKitListImage(photo) {
    return imagekitUrl(
        `tr:h-${IMAGE_SIZE.listPhoto},w-${IMAGE_SIZE.listPhoto},q-100,pr-true,fo-auto,lo-true,${format},dpr-${PixelRatio.get()}/${photo}`
    );
}

function imageKitListImagelqip(photo) {
    return imagekitUrl(`tr:h-${IMAGE_SIZE.listPhoto},w-${IMAGE_SIZE.listPhoto},q-1,bl-10,f-webp/${photo}`);
}

function imageKitAvatar(photo) {
    return imagekitUrl(
        `tr:h-${IMAGE_SIZE.avatar},w-${IMAGE_SIZE.avatar},r-${IMAGE_SIZE.avatar},q-100,pr-true,fo-face,lo-true,${format},dpr-${PixelRatio.get()}/${photo}`
    );
}

function imageKitPhotoGalleryMainImage(photo, cropMode = 'cm-pad_resize') {
    return imagekitUrl(
        `tr:h-${IMAGE_SIZE.galleryMain},w-${
            Dimensions.get('window').width
        },q-100,pr-true,${cropMode},fo-auto,lo-true,${format},dpr-${PixelRatio.get()}/${photo}`
    );
}

function imageKitPhotoGalleryMainImageLqip(photo, cropMode = 'cm-pad_resize') {
    return imagekitUrl(
        `tr:h-${IMAGE_SIZE.galleryMain},w-${Dimensions.get('window').width},q-1,${cropMode},bl-10,f-webp/${photo}`
    );
}

// Card.Cover's frame (Material's 16:9 card media). ImageKit crops the photo to it at the card's own width, so the
// photo is fetched at the size the card shows it, whatever the window.
const CARD_ASPECT_RATIO = 'ar-16-9';

/**
 * @param {string|string[]} photo
 * @param {number} width the card's width, in dp
 */
function imageKitCard(photo, width) {
    return imagekitUrl(
        `tr:w-${Math.round(
            width
        )},${CARD_ASPECT_RATIO},q-100,pr-true,fo-auto,lo-true,${format},dpr-${PixelRatio.get()}/${photo}`
    );
}

/**
 * @param {string|string[]} photo
 * @param {number} width the card's width, in dp
 */
function imageKitCardLqip(photo, width) {
    return imagekitUrl(`tr:w-${Math.round(width)},${CARD_ASPECT_RATIO},q-1,bl-10,f-webp/${photo}`);
}

export {
    itemSeparator,
    showActionSheet,
    hideActionSheet,
    imagekitUrl,
    imageKitListImage,
    imageKitAvatar,
    imageKitPhotoGalleryMainImage,
    imageKitPhotoGalleryMainImageLqip,
    imageKitCard,
    imageKitCardLqip,
    imageKitListImagelqip,
    isPublicUrl,
    IMAGE_SIZE,
};
