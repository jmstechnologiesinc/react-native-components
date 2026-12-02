// The URL @imagekit/javascript builds its URLs with: React Native's own lacks what it needs (ImageKit's React Native
// guide). The polyfill leaves the web's alone.
import 'react-native-url-polyfill/auto';
import { Dimensions, Linking, PixelRatio, Platform } from 'react-native';

import { buildSrc } from '@imagekit/javascript';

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

// The format ImageKit delivers. A browser's Accept header picks it (ImageKit's automatic format, the `f` default
// `auto`: imagekit.io/docs/image-optimization), so the web names none. «Mobile apps do not always send these headers.
// You can force the output format using URL transformation parameters» (same page): an app names one, WebP where AVIF
// is not decoded (Android's Image decodes AVIF only from API 31, iOS before 16 not at all; WebP since 14).
const format = Platform.OS === 'web' ? undefined : isAVIFSupported() ? 'avif' : 'webp';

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
    /**
     * A list row's leading photo (ListPhoto): MD3's list item leading image, 56 × 56 dp with square corners in
     * Baseline (Compose material3 ListTokens ItemLeadingImageWidth/Height, ItemLeadingImageShape CornerNone), Paper's
     * List.Image size.
     */
    listPhoto: 56,
    /**
     * A list row's leading avatar (a store's, a driver's): MD3's list item leading avatar, 40 dp (Compose material3
     * ListTokens LeadingAvatarSize), as the library's own list avatar (Landing/listLeading).
     */
    listAvatar: 40,
    /**
     * A gallery's thumbnails to pick its photo from (PhotoGallery): MD3 carousel small items, 40–56 dp
     * (m3.material.io/components/carousel/specs), at its largest, the list photo's size.
     */
    galleryThumbnail: 56,
    /**
     * A store's editable gallery's thumbnails (DraggablePhotoGallery), larger than a carousel's (listed deviation, owner
     * 2026-12-02): each carries its remove button, whose 48 dp touch target would cover a 56 dp photo.
     */
    editableThumbnail: 76,
    /** A profile avatar (ImagePickerAvatar). */
    avatar: 150,
    /** A gallery's main photo band (PhotoGalleryMainImage). */
    galleryMain: 195,
});

/**
 * A thumbnail (a list row's photo, a gallery's, a store's avatar in a row): square, the whole photo padded white
 * (`thumbnail` profile), fetched at the size it is drawn at.
 *
 * @param {string} photo
 * @param {number} size the thumbnail's side, in dp (IMAGE_SIZE)
 */
function imageKitListImage(photo, size = IMAGE_SIZE.listPhoto) {
    return imageKitImage(photo, IMAGE_PROFILE.thumbnail, size);
}

/**
 * Kept for the library's public API: a thumbnail takes no placeholder (REV 3 §6.4, measured: a cold placeholder does not
 * arrive before a thumbnail, and doubles a list's requests); its container's surface shows until it loads.
 */
function imageKitListImagelqip() {
    return undefined;
}

/**
 * A person's avatar, square around the face with a margin (`face` profile), fetched at the size it is drawn at.
 *
 * @param {string} photo
 * @param {number} size the avatar's side, in dp (IMAGE_SIZE.avatar, a profile's; IMAGE_SIZE.listAvatar, a row's)
 */
function imageKitAvatar(photo, size = IMAGE_SIZE.avatar) {
    return imageKitImage(photo, IMAGE_PROFILE.face, size);
}

// A gallery's main photo at `width` (the width the band is shown at; the window's when the host does not know it), as
// a product's (imageKitFramedImage). No component of the library or its apps calls it (2026-12-02); it is public API,
// so it stays until it is retired, on the profiles: its own URL was quality 100 and lossless, which ImageKit advises
// against («Avoid setting your image quality at 100»). `cropMode` is no longer read: a product's photo is contained.
function imageKitPhotoGalleryMainImage(photo, cropMode, width = Dimensions.get('window').width) {
    return imageKitFramedImage(photo, width, ASPECT_RATIO.product);
}

function imageKitPhotoGalleryMainImageLqip(photo, cropMode, width = Dimensions.get('window').width) {
    return imageKitFramedImageLqip(photo, width, ASPECT_RATIO.product);
}

/**
 * A store's card cover (Material's card media, 16:9: ASPECT_RATIO.store), cropped around its subject (`scene` profile)
 * and fetched at the card's own width, whatever the window.
 *
 * @param {string} photo
 * @param {number} width the card's width, in dp
 */
function imageKitCard(photo, width) {
    return imageKitImage(photo, IMAGE_PROFILE.scene, width);
}

/** imageKitCard's placeholder (a cover is a large image, REV 3 §6.4). */
function imageKitCardLqip(photo, width) {
    return imageKitImage(photo, IMAGE_PROFILE.scene, width, { placeholder: true });
}

/**
 * The shapes a gallery frames its main photo in (owner, 2026-12-02): every photo of a kind the same shape (MD3 spacing:
 * product thumbnails «use identical sizes and styles», whatever the originals' ratios), within the 9:16–16:9 range of an
 * MD3 carousel item, each one of Android's recommended ratios («16:9, 3:2, 4:3, 1:1, 3:4, 2:3»: developer.android.com
 * design › grids and units). A product is square (owner, 2026-12-02: 1:1, the recommended ratio nearest the Figma
 * product preview panel's 392 × 360, which is not one). A store is 16:9, its
 * card's cover in the feed (imageKitCard), so its photo is cropped the same way wherever it shows. A thumbnail is
 * square, as MD3's list item leading image (IMAGE_SIZE.listPhoto).
 */
const ASPECT_RATIO = Object.freeze({
    product: Object.freeze({ width: 1, height: 1 }),
    store: Object.freeze({ width: 16, height: 9 }),
    thumbnail: Object.freeze({ width: 1, height: 1 }),
});

/**
 * How a photo fills its shape (REV 3 §4.2, imagekit.io/docs/image-resize-and-crop). `contain` keeps the whole photo
 * (the owner's default for products, 2026-12-02, as their photos do not say what they show), padded transparent
 * (ImageKit's `bg` with an alpha, `RRGGBBAA`, `00` transparent), so the bands are its frame's own MD3 surface color,
 * in either theme: owner 2026-12-02, over the blurred copy (`bg-blurred`), which a square frame showed as a second
 * photo behind the first. Every format a photo is delivered in keeps the alpha (WebP and AVIF, forced in an app;
 * ImageKit's automatic format on the web). `cover` crops it around its subject; `face` around a face, at ImageKit's own
 * framing (no zoom of ours).
 */
const FIT = Object.freeze({
    contain: Object.freeze({ cropMode: 'pad_resize', background: 'FFFFFF00' }),
    cover: Object.freeze({ focus: 'auto' }),
    face: Object.freeze({ focus: 'face' }),
});

/**
 * The image profiles (REV 3 §5): each kind of photo's shape, fit and quality, and whether it is large enough for a
 * placeholder. Quality 85 on a product's photos, its thumbnails too («eCommerce, which depend on image quality to drive
 * conversions, can choose a quality level between 85 and 95»: imagekit.io/docs/image-optimization), the account's 80
 * elsewhere.
 *
 * - `thumbnail`: product.listThumb, product.galleryThumb, product.editThumb, store.avatar, vehicle.listThumb.
 * - `product`: product.hero.
 * - `scene`: store.cover, store.header, vehicle.hero.
 * - `face`: person.avatarList, person.avatarProfile.
 */
const IMAGE_PROFILE = Object.freeze({
    thumbnail: Object.freeze({ aspectRatio: ASPECT_RATIO.thumbnail, fit: FIT.contain, quality: 85 }),
    product: Object.freeze({ aspectRatio: ASPECT_RATIO.product, fit: FIT.contain, quality: 85, large: true }),
    scene: Object.freeze({ aspectRatio: ASPECT_RATIO.store, fit: FIT.cover, quality: 80, large: true }),
    face: Object.freeze({ aspectRatio: ASPECT_RATIO.thumbnail, fit: FIT.face, quality: 80 }),
});

/**
 * The widths ImageKit's SDK fetches an image at: its documented default image and device breakpoints
 * (@imagekit/javascript 5.5.1, GetImageAttributesOptions `imageBreakpoints` and `deviceBreakpoints`), which it rounds a
 * width up to (getResponsiveImageAttributes) and does not export. One set of widths keeps a photo to a few variants in
 * ImageKit's cache, whatever width its frame is measured at.
 */
const IMAGEKIT_WIDTHS = Object.freeze([16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840]);

// «Capping the DPR value to 2 can provide sufficiently high visual quality, even on higher display densities»
// (imagekit.io/docs/production-checklist).
const MAX_PIXEL_RATIO = 2;

/** A slot's width in dp, in pixels at the device's density up to 2, rounded up to ImageKit's next width. */
const imageKitWidth = (width) => {
    const pixels = Math.round(width * Math.min(PixelRatio.get(), MAX_PIXEL_RATIO));
    return IMAGEKIT_WIDTHS.find((step) => step >= pixels) ?? IMAGEKIT_WIDTHS[IMAGEKIT_WIDTHS.length - 1];
};

// ImageKit's placeholder: the same image, at quality 10 and blurred (imagekit.io/docs/image-optimization, LQIP).
const PLACEHOLDER = Object.freeze({ quality: 10, blur: 90 });

/**
 * A photo by its profile, at a slot `width` in dp, built by ImageKit's SDK as its own responsive images are: the
 * profile's crop to its shape first, at the photo's full resolution, then `{ width, crop: 'at_max' }`, which scales it
 * down and never up (@imagekit/javascript getResponsiveImageAttributes). A placeholder only for a large profile.
 * Nothing when there is no photo; a public URL (not in ImageKit) as it is.
 *
 * @param {string} photo
 * @param {{aspectRatio: {width: number, height: number}, fit: object, quality: number, large?: boolean}} profile
 * @param {number} width
 * @param {{placeholder?: boolean}} [options]
 */
function imageKitImage(photo, profile, width, { placeholder = false } = {}) {
    if (typeof photo !== 'string' || photo.length === 0) return undefined;
    if (isPublicUrl(photo)) return placeholder ? undefined : photo;
    if (placeholder && !profile.large) return undefined;

    return buildSrc({
        urlEndpoint: imageKitEndpoint(),
        src: photo,
        transformation: [
            profileStep(profile),
            ...(placeholder ? [PLACEHOLDER] : []),
            { width: imageKitWidth(width), crop: 'at_max' },
        ],
    });
}

const imageKitEndpoint = () => `https://ik.imagekit.io/${Config.IMAGEKIT_URL}`;

// The profile's crop to its shape, its quality and (in an app) its format: the first step of every photo's URL.
const profileStep = ({ aspectRatio, fit, quality }) => ({
    aspectRatio: `${aspectRatio.width}-${aspectRatio.height}`,
    ...fit,
    quality,
    ...(format ? { format } : {}),
});

/**
 * A photo for a slot `width` dp wide, as each platform loads it: the URL an app loads (`uri`) and its placeholder's
 * (`lqipUri`, a large profile's), and for the web what ImageKit's React Image builds its responsive srcset from
 * (`imageKit`: the photo's path, the account's endpoint, the profile's step and the slot's width; the Image adds each
 * candidate's `{ width, crop: 'at_max' }` itself: imagekit.io/docs/integration/react). A public URL (not in ImageKit)
 * is `{ uri }` alone; no photo, nothing.
 */
function imageKitSource(photo, profile, width) {
    const uri = imageKitImage(photo, profile, width);
    if (!uri) return undefined;
    if (isPublicUrl(photo)) return { uri };
    return {
        uri,
        lqipUri: imageKitImage(photo, profile, width, { placeholder: true }),
        imageKit: { src: photo, urlEndpoint: imageKitEndpoint(), transformation: [profileStep(profile)], width },
    };
}

/** A store's card cover (imageKitCard) as each platform loads it (imageKitSource). */
function imageKitCardSource(photo, width) {
    return imageKitSource(photo, IMAGE_PROFILE.scene, width);
}

/** A gallery's photo in its frame (imageKitFramedImage) as each platform loads it (imageKitSource). */
function imageKitFramedSource(photo, width, aspectRatio) {
    return imageKitSource(photo, frameProfile(aspectRatio), width);
}

const sameShape = (a, b) => a.width * b.height === a.height * b.width;

// A frame's profile by its shape: a product's photo or a thumbnail as such, any other shape (a store's, a vehicle's)
// a scene cropped to it.
function frameProfile(aspectRatio) {
    if (sameShape(aspectRatio, ASPECT_RATIO.product)) return IMAGE_PROFILE.product;
    if (sameShape(aspectRatio, ASPECT_RATIO.thumbnail)) return IMAGE_PROFILE.thumbnail;
    return { ...IMAGE_PROFILE.scene, aspectRatio };
}

/**
 * A gallery's photo in its frame, at the frame's own width, as an MD3 carousel item masks its image to its shape: the
 * profile of the frame's shape (frameProfile).
 *
 * @param {string} photo
 * @param {number} width the frame's width, in dp
 * @param {{width: number, height: number}} aspectRatio one of ASPECT_RATIO
 */
function imageKitFramedImage(photo, width, aspectRatio) {
    return imageKitImage(photo, frameProfile(aspectRatio), width);
}

/** imageKitFramedImage's placeholder: the same crop, blurred, so it lines up with the photo that replaces it. */
function imageKitFramedImageLqip(photo, width, aspectRatio) {
    return imageKitImage(photo, frameProfile(aspectRatio), width, { placeholder: true });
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
    imageKitCardSource,
    imageKitFramedImage,
    imageKitFramedImageLqip,
    imageKitFramedSource,
    imageKitListImagelqip,
    isPublicUrl,
    IMAGE_SIZE,
    ASPECT_RATIO,
};
