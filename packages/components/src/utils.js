// ImageKit's SDK builds its URLs with the WHATWG URL, which React Native's own lacks (ImageKit's React Native guide:
// imagekit.io/docs/integration/react-native). On the web the polyfill leaves the browser's URL alone.
import 'react-native-url-polyfill/auto';
import { Dimensions, Linking, Platform } from 'react-native';

import { buildSrc, getResponsiveImageAttributes } from '@imagekit/javascript';

import { Config } from './Config';
import { SIZE_CLASS } from './Layout/metrics';

export const makeLinkingCall = (phoneNumber) => {
    if (Platform.OS === 'android') {
        Linking.openURL(`tel: +${phoneNumber}`);
    } else {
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

/*
 * ImageKit photos (plan ~/daxir/PLAN-IMAGENES-IMAGEKIT-MD3-2026-12-02.md §4, §0c). Every URL is built by ImageKit's
 * SDK as its responsive images are: the photo is first cut to its slot's shape at full resolution, then the SDK adds
 * `{ width, crop: 'at_max' }`, which scales it down and never up. `getResponsiveImageAttributes({ width })` picks the
 * SDK's breakpoints for the slot at 1× and 2× and returns the 2× one as `src`: one URL per slot, at the density
 * ImageKit advises capping at («Capping the DPR value to 2 can provide sufficiently high visual quality»:
 * imagekit.io/docs/production-checklist).
 */

// The format each platform is delivered in. «Mobile apps do not always send these headers. You can force the output
// format using URL transformation parameters» (imagekit.io/docs/image-optimization): Android gets WebP, which it decodes
// natively (developer.android.com/media/platform/supported-formats); iOS gets JPEG, the format React Native documents
// for it (owner decision O7). The web names none: the browser's Accept header picks it.
const FORMAT = Platform.select({ ios: 'jpg', android: 'webp', default: undefined });

// How a photo fills its shape (imagekit.io/docs/image-resize-and-crop). `contain` keeps the whole photo, padded white
// (owner decision O1; the background ImageKit's e-commerce guide shows for products); `cover` cuts it around its
// subject; `face` around a face; `center` around its centre, ImageKit's default, which names no focus.
const FIT = Object.freeze({
    contain: Object.freeze({ cropMode: 'pad_resize', background: 'FFFFFF' }),
    cover: Object.freeze({ focus: 'auto' }),
    face: Object.freeze({ focus: 'face' }),
    center: Object.freeze({}),
});

// «eCommerce, which depend on image quality to drive conversions, can choose a quality level between 85 and 95»
// (imagekit.io/docs/image-optimization): a product's photos. Everything else keeps the account's default, 80.
const PRODUCT_QUALITY = 85;
const DEFAULT_QUALITY = 80;

// The loading placeholder's width: the same photo, cut the same, 40 px wide, as Material Design's site loads its
// thumbnails (m3.material.io, the photo's `=s40` behind it while it loads, measured 2026-12-04; owner: identical
// replica). It is blurred where it is drawn (BlurPlaceholder), not by ImageKit.
const PLACEHOLDER_WIDTH = 40;

// The widths, in px, a photo's srcset offers the browser, four of the SDK's own breakpoints: «you can pick three or four
// candidates» (imagekit.io/responsive-images), since «too many variants of the same image can hinder CDN caching»
// (imagekit.io/guides/image-optimization). A card at 1×, a phone at 2× and at 3×, and a page's main photo at 2×.
const SRCSET_WIDTHS = Object.freeze([384, 828, 1200, 1920]);

/**
 * The shape of a gallery's main photo on a compact window, by what the gallery shows. A product is 3:2, the shape of
 * its menu card's photo (MediaCard), so the product shows the photo the customer tapped, uncut: a product's photos
 * are taken 3:2 (owner, 2026-12-04, replacing the Android Adaptive UI Samples' 4:3 of 2026-12-02); a store and a
 * vehicle are 16:9 (owner decision O2).
 */
const GALLERY_ASPECT_RATIO = Object.freeze({ product: 3 / 2, store: 16 / 9, vehicle: 16 / 9 });

/**
 * From MD3's medium window up, a store's photo is 2:1, the shape of the samples' featured block at medium, expanded and
 * large (589 × 284, 729 × 346, 948 × 434) and the widest MD3 gives a carousel's hero item (m3.material.io/components/
 * carousel/specs), so it no longer fills most of the window's height.
 */
const WIDE_GALLERY_ASPECT_RATIO = Object.freeze({ ...GALLERY_ASPECT_RATIO, store: 2 });

/**
 * A gallery's main photo's shape for a window of `sizeClass` (Layout SIZE_CLASS).
 *
 * @param {'product'|'store'|'vehicle'} kind
 * @param {string} [sizeClass]
 */
const galleryAspectRatio = (kind, sizeClass = SIZE_CLASS.COMPACT) =>
    (sizeClass === SIZE_CLASS.COMPACT ? GALLERY_ASPECT_RATIO : WIDE_GALLERY_ASPECT_RATIO)[kind];

/** The size the library's list photos and gallery thumbnails are drawn at (Paper's List.Image, PhotoGalleryItem). */
// In dp, unscaled: the library on official Paper draws without size-matters (the web never scaled them either).
const LIST_IMAGE_SIZE = 76;

/** The size Paper's Avatar.Image is drawn at when given none (the fork's default), as the library's rows use it. */
const AVATAR_SIZE = 64;

/**
 * The MD3 sizes the library's own pieces draw their photos at (the paper-oficial layout, owner 2026-12-02), each
 * fetched at that same size through the builders below.
 */
const IMAGE_SIZE = Object.freeze({
    /**
     * A list row's leading photo (ListPhoto): MD3's list item leading image, 56 × 56 dp (Compose material3 ListTokens
     * ItemLeadingImageWidth/Height), Paper's List.Image size; its corners are Expressive's 8 dp (ListPhoto).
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
    /**
     * A detail header's image (a store's in the cart, the review and the order, StoreHeader): the Material 3 Design
     * Kit's «Examples/Detailed view-Mobile» › Header › Image, 136 × 136 dp, Corner/Extra-large (28 dp), at every window
     * size (owner, 2026-12-04: «136 dp everywhere»).
     */
    detailHeaderImageCompact: 136,
});

/**
 * A product photo is `{ path, kind: 'food' | 'item', removeBackground, cutoutPath }` (the server sends a stored path
 * the same way); any other photo is its path. The path shown is the cutout once the background is removed.
 */
const photoPath = (photo) => {
    if (typeof photo === 'string') return photo;
    if (photo?.removeBackground && photo?.cutoutPath) return photo.cutoutPath;
    return photo?.path;
};

// Food fills its frame; any other product is shown whole (owner decision O3).
const productFit = (photo) => (photo?.kind === 'food' ? FIT.cover : FIT.contain);

// What each gallery cuts its photos to: its main photo, and the square thumbnails under it.
const GALLERY_PROFILE = Object.freeze({
    product: Object.freeze({ quality: PRODUCT_QUALITY, fit: productFit, thumbnailFit: productFit }),
    store: Object.freeze({ quality: DEFAULT_QUALITY, fit: () => FIT.cover, thumbnailFit: () => FIT.cover }),
    vehicle: Object.freeze({ quality: DEFAULT_QUALITY, fit: () => FIT.cover, thumbnailFit: () => FIT.contain }),
});

const imageKitEndpoint = () => `https://ik.imagekit.io/${Config.IMAGEKIT_URL}`;

// ImageKit's `ar` for each shape the library draws photos in (imagekit.io/docs/image-resize-and-crop). A shape missing
// here is a programming error: it throws rather than cut the photo to another shape than its frame's.
const ASPECT_RATIO_PARAMS = new Map([
    [1, '1-1'],
    [4 / 3, '4-3'],
    // A horizontal media card's photo (MediaCard): the Android ratio nearest the samples' 158 × 108.
    [3 / 2, '3-2'],
    [16 / 9, '16-9'],
    [2, '2-1'],
]);

const aspectRatioParam = (ratio) => {
    const param = ASPECT_RATIO_PARAMS.get(ratio);
    if (!param) throw new Error(`utils: no ImageKit aspect ratio for ${ratio}`);
    return param;
};

// A profile's cut to its shape, its quality and (in an app) its format: the first step of every photo's URL, the same
// for the URL an app loads and the srcset ImageKit's React Image builds on the web.
const profileStep = ({ aspectRatio, fit, quality }) => ({
    aspectRatio: aspectRatioParam(aspectRatio),
    ...fit,
    quality,
    ...(FORMAT ? { format: FORMAT } : {}),
});

/**
 * A photo cut to `aspectRatio` with `fit` at `quality`, for a slot `width` dp wide; with `placeholder`, the same cut
 * PLACEHOLDER_WIDTH px wide, whatever the slot. Nothing without a photo; a public URL (a photo not in ImageKit, a signed
 * URL) as it is, with no placeholder.
 */
function imageKitImage(photo, profile, width, { placeholder = false } = {}) {
    const path = photoPath(photo);
    if (typeof path !== 'string' || path.length === 0 || !(width > 0)) return undefined;
    if (isPublicUrl(path)) return placeholder ? undefined : path;

    if (placeholder) {
        return buildSrc({
            src: path,
            urlEndpoint: imageKitEndpoint(),
            transformation: [profileStep(profile), { width: PLACEHOLDER_WIDTH }],
        });
    }
    return getResponsiveImageAttributes({
        src: path,
        urlEndpoint: imageKitEndpoint(),
        width: Math.round(width),
        transformation: [profileStep(profile)],
    }).src;
}

/**
 * A photo for a slot `width` dp wide as each platform loads it (ImageKitPlaceholderImage): the URL an app loads
 * (`uri`), its loading placeholder (`lqipUri`), and for the web what ImageKit's React Image builds its responsive
 * srcset and lazy loading from (`imageKit`: the photo's path, the account's endpoint, the profile's step and the slot's
 * width as `sizes`; the Image adds each candidate's `{ width, crop: 'at_max' }` itself: imagekit.io/docs/integration/
 * javascript). The srcset is the same at every width, so a resized slot changes `sizes` alone and the browser decides
 * whether it needs another candidate (owner, 2026-12-11: a resized window loaded its photos again).
 * A public URL (not in ImageKit) is `{ uri }` alone; no photo, nothing.
 */
function imageKitSource(photo, profile, width) {
    const uri = imageKitImage(photo, profile, width);
    if (!uri) return undefined;
    const path = photoPath(photo);
    if (isPublicUrl(path)) return { uri };
    return {
        uri,
        lqipUri: imageKitImage(photo, profile, width, { placeholder: true }),
        imageKit: {
            src: path,
            urlEndpoint: imageKitEndpoint(),
            transformation: [profileStep(profile)],
            sizes: `${Math.round(width)}px`,
            deviceBreakpoints: SRCSET_WIDTHS,
            imageBreakpoints: [],
        },
    };
}

/**
 * A square thumbnail: a list row's photo, a gallery's thumbnail, an option's photo.
 *
 * @param {string|object} photo
 * @param {number} [size] the thumbnail's side, in dp
 * @param {'product'|'store'|'vehicle'} [kind] what it shows
 */
function imageKitListImage(photo, size = LIST_IMAGE_SIZE, kind = 'product') {
    return imageKitImage(photo, listProfile(photo, kind), size);
}

/**
 * imageKitListImage's loading placeholder: every public photo takes one, a thumbnail too (owner, 2026-12-04: one
 * mechanism for every photo, m3.material.io's).
 */
function imageKitListImagelqip(photo, size = LIST_IMAGE_SIZE, kind = 'product') {
    return imageKitImage(photo, listProfile(photo, kind), size, { placeholder: true });
}

const listProfile = (photo, kind) => ({
    aspectRatio: 1,
    fit: GALLERY_PROFILE[kind].thumbnailFit(photo),
    quality: GALLERY_PROFILE[kind].quality,
});

// The avatars' cuts: a person square around the face; a store's photo around its subject (a scene, not a face); a
// store's logo whole, never cut.
const AVATAR_PROFILE = Object.freeze({ aspectRatio: 1, fit: FIT.face, quality: DEFAULT_QUALITY });
const STORE_AVATAR_PROFILE = Object.freeze({ aspectRatio: 1, fit: FIT.cover, quality: DEFAULT_QUALITY });
const LOGO_PROFILE = Object.freeze({ aspectRatio: 1, fit: FIT.contain, quality: DEFAULT_QUALITY });

/**
 * A person's avatar, square around the face.
 *
 * @param {string} photo
 * @param {number} [size] the avatar's side, in dp
 */
function imageKitAvatar(photo, size = IMAGE_SIZE.avatar) {
    return imageKitImage(photo, AVATAR_PROFILE, size);
}

/** imageKitAvatar's loading placeholder (a person's photo is public: owner, 2026-12-04). */
function imageKitAvatarLqip(photo, size = IMAGE_SIZE.avatar) {
    return imageKitImage(photo, AVATAR_PROFILE, size, { placeholder: true });
}

/** A store's photo as an avatar: square, cut around its subject (a store photo is a scene, not a face). */
function imageKitStoreAvatar(photo, size) {
    return imageKitImage(photo, STORE_AVATAR_PROFILE, size);
}

/** imageKitStoreAvatar's loading placeholder. */
function imageKitStoreAvatarLqip(photo, size) {
    return imageKitImage(photo, STORE_AVATAR_PROFILE, size, { placeholder: true });
}

/** A store's logo as an avatar: square and whole, never cut. */
function imageKitLogo(logo, size) {
    return imageKitImage(logo, LOGO_PROFILE, size);
}

/** imageKitLogo's loading placeholder. */
function imageKitLogoLqip(logo, size) {
    return imageKitImage(logo, LOGO_PROFILE, size, { placeholder: true });
}

const galleryProfile = (photo, kind, aspectRatio) => ({
    aspectRatio,
    fit: GALLERY_PROFILE[kind].fit(photo),
    quality: GALLERY_PROFILE[kind].quality,
});

/**
 * A gallery's main photo cut to its frame's shape (galleryAspectRatio; a compact window's by default), at the frame's
 * width.
 *
 * @param {string|object} photo
 * @param {number} width the frame's width, in dp
 * @param {'product'|'store'|'vehicle'} [kind]
 * @param {number} [aspectRatio] the frame's shape
 */
function imageKitGalleryImage(photo, width, kind = 'product', aspectRatio = GALLERY_ASPECT_RATIO[kind]) {
    return imageKitImage(photo, galleryProfile(photo, kind, aspectRatio), width);
}

/** imageKitGalleryImage as each platform loads it (imageKitSource): a card's or a gallery frame's photo. */
function imageKitGallerySource(photo, width, kind = 'product', aspectRatio = GALLERY_ASPECT_RATIO[kind]) {
    return imageKitSource(photo, galleryProfile(photo, kind, aspectRatio), width);
}

/** imageKitGalleryImage's placeholder: a gallery's main photo is a large image. */
function imageKitGalleryImageLqip(photo, width, kind = 'product', aspectRatio = GALLERY_ASPECT_RATIO[kind]) {
    return imageKitImage(photo, galleryProfile(photo, kind, aspectRatio), width, { placeholder: true });
}

// Kept for the public API: a product gallery's main photo at `width` (the window's by default). `cropMode` is no
// longer read: a product photo's fit follows its kind.
function imageKitPhotoGalleryMainImage(photo, cropMode, width = Dimensions.get('window').width) {
    return imageKitGalleryImage(photo, width, 'product');
}

function imageKitPhotoGalleryMainImageLqip(photo, cropMode, width = Dimensions.get('window').width) {
    return imageKitGalleryImageLqip(photo, width, 'product');
}

/**
 * A store's card cover, cut around its subject to the cover's shape (Card.Cover's 16:9 media unless the card draws
 * another), at the card's width, so the cover never cuts the photo a second time.
 *
 * @param {string} photo
 * @param {number} width the card's width, in dp
 * @param {number} [aspectRatio] the cover's shape
 */
function imageKitCard(photo, width, aspectRatio = 16 / 9) {
    return imageKitGalleryImage(photo, width, 'store', aspectRatio);
}

/** imageKitCard's placeholder (a cover is a large image). */
function imageKitCardLqip(photo, width, aspectRatio = 16 / 9) {
    return imageKitGalleryImageLqip(photo, width, 'store', aspectRatio);
}

/**
 * A landing page's photo as each platform loads it (imageKitSource), cut to its frame around its centre
 * (owner, 2026-12-15: the landings' photos are composed for it; cut around the faces, the scenes lost what their people
 * hold). ImageKit's docs give the face focus to profile pictures (imagekit.io/docs/image-resize-and-crop).
 *
 * @param {{path: string}} photo
 * @param {number} width the frame's width, in dp
 * @param {number} aspectRatio the frame's shape
 */
function imageKitLandingSource(photo, width, aspectRatio) {
    return imageKitSource(photo, { aspectRatio, fit: FIT.center, quality: DEFAULT_QUALITY }, width);
}

export {
    AVATAR_SIZE,
    IMAGE_SIZE,
    GALLERY_ASPECT_RATIO,
    galleryAspectRatio,
    LIST_IMAGE_SIZE,
    imageKitGalleryImage,
    imageKitGalleryImageLqip,
    imageKitGallerySource,
    imageKitStoreAvatar,
    imageKitStoreAvatarLqip,
    imageKitLogo,
    imageKitLogoLqip,
    imageKitAvatarLqip,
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
    imageKitLandingSource,
    imageKitListImagelqip,
    isPublicUrl,
};
