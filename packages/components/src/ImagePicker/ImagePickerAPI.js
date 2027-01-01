import { Linking, Alert } from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { RESULTS } from 'react-native-permissions';
import { checkAndAskForPermissionCamara } from './utils';
import pickPdf from './pickPdf';

// What every pick asked for before a caller could pass options of its own (`takePhoto(options)`): a photo at full
// quality, with its base64. A caller's options are laid over these.
const DEFAULT_OPTIONS = Object.freeze({ mediaType: 'photo', quality: 1, includeBase64: true });

/**
 * A photo the app uploads to Cloud Storage (a profile, store, product or vehicle photo; plan §6): the original at full
 * quality (ImageKit: «always start with a high-quality master image»), with no base64, since the file itself is
 * uploaded. `compatible`: iOS hands a JPEG instead of a HEIC, which the server cannot decode; `conversionQuality` 1:
 * Android converts a HEIC to JPEG at full quality (react-native-image-picker's README, as DocumentCaptureCard does).
 *
 * `maxWidth`/`maxHeight` (the picker's own resize, iOS and Android; the web picker has none): a 48 or 50 MP camera
 * photo is brought within 4096 px on the device, instead of being refused by the server (ImageKit transforms at most
 * 25 MP, server storage.js). 4096 keeps every size the SDK can ask for (its largest breakpoint is 3840) and stays under
 * the cap at any shape (4096² ≈ 16.8 MP); a smaller photo is not resized.
 */
export const PHOTO_CAPTURE_OPTIONS = Object.freeze({
    quality: 1,
    includeBase64: false,
    assetRepresentationMode: 'compatible',
    conversionQuality: 1,
    maxWidth: 4096,
    maxHeight: 4096,
});

/**
 * The shortest side a photo needs, in pixels, which the server enforces too (plan §6, owner decision O4): a product,
 * store or vehicle photo fills a detail pane of up to 380 dp at 2×; an avatar or a logo a 150 dp circle at 2×.
 */
export const PHOTO_MIN_SIDE = Object.freeze({ photo: 800, avatar: 320 });

/** Whether a picked asset is large enough; an asset whose size the picker did not report is left to the server. */
export const isPhotoLargeEnough = (asset, minSide) =>
    !(asset?.width > 0 && asset?.height > 0) || Math.min(asset.width, asset.height) >= minSide;

/**
 * The bytes a photo must stay under, which the server enforces: Firebase `storage.rules` takes an upload under
 * `uploads/{uid}` only while `request.resource.size < 10 * 1024 * 1024`, and `functions/storage.js` `MAX_PHOTO_BYTES`
 * checks it again. Above it the upload is refused as `storage/unauthorized`, which says nothing about the size
 * (daxir-qa #154); the app's photo requirement texts already say «up to 10 MB».
 */
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

// The bytes a base64 data URL holds: three per four characters, less its `=` padding (RFC 4648 §4).
const dataUrlBytes = (uri) => {
    const comma = typeof uri === 'string' && uri.startsWith('data:') ? uri.indexOf(',') : -1;
    if (comma < 0 || !uri.slice(0, comma).endsWith(';base64')) return undefined;
    const base64 = uri.slice(comma + 1);
    const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
    return (base64.length * 3) / 4 - padding;
};

/**
 * Whether a picked asset is under PHOTO_MAX_BYTES (daxir-qa #154), so the host can say why before the upload instead
 * of after the server's refusal. Its size is react-native-image-picker's `fileSize` on iOS and Android; on the web
 * the picker reports none and hands the file as a base64 data URL (its `platforms/web.ts` `readFile`), whose bytes are
 * the ones the upload sends. An asset whose size cannot be told is left to the server, as `isPhotoLargeEnough` does.
 */
export const isPhotoSmallEnough = (asset) => {
    const bytes = asset?.fileSize > 0 ? asset.fileSize : dataUrlBytes(asset?.uri);
    return bytes === undefined || bytes < PHOTO_MAX_BYTES;
};

/**
 * Whether the picker could open the file picked (daxir-qa #498), so the host can say so before a send the server would
 * answer with «nothing was uploaded». On the web react-native-image-picker reports no error for an image the browser
 * cannot open (damaged, a HEIC, a text named `.jpg`): it hands it as 0 × 0 and without the `base64` it was asked for
 * (its `platforms/web.ts` `returnRaw`). So where the asset carries its content, that content tells; where it carries
 * none (PHOTO_CAPTURE_OPTIONS asks for none), its size does. The file's name or type is never asked: either can lie.
 */
export const isFileReadable = (asset) =>
    asset?.base64 === undefined ? !(asset?.width === 0 && asset?.height === 0) : Boolean(asset.base64);

// react-native-image-picker's `errorCode` for a pick its platform refused for want of a permission; its other codes
// (`camera_unavailable`, `others`) are failures a setting cannot fix.
const PERMISSION_ERROR = 'permission';

// The answers of a camera permission request that Settings can change; anything else (`unavailable`, a request that
// threw) is a failure, not a refusal.
const PERMISSION_REFUSED = Object.freeze([RESULTS.DENIED, RESULTS.BLOCKED]);

/**
 * Takes one photo with the camera, picks one from the library, or picks one PDF.
 *
 * `takePhoto(options)`, `chooseFromLibrary(options)` and `choosePdf()` always resolve, and never reject, so a caller
 * never waits on a pick that ended: with the picked asset, or with `null` when nothing was picked — cancelled
 * (silently), refused a permission (the permission alert, with a way to Settings) or failed (the generic failure
 * alert). `options` are react-native-image-picker's, laid over `DEFAULT_OPTIONS`.
 */
class ImagePickerAPI {
    constructor({
        titlePermissionCamera,
        titlePermissionPhotos,
        descriptionPermissionCamera,
        descriptionPermissionPhotos,
        cancelPermission,
        settingPermission,
        titleFailure,
        descriptionFailure,
        closeFailure,
    }) {
        this.titlePermissionCamera = titlePermissionCamera;
        this.titlePermissionPhotos = titlePermissionPhotos;
        this.descriptionPermissionCamera = descriptionPermissionCamera;
        this.descriptionPermissionPhotos = descriptionPermissionPhotos;
        this.cancelPermission = cancelPermission;
        this.settingPermission = settingPermission;
        this.titleFailure = titleFailure;
        this.descriptionFailure = descriptionFailure;
        this.closeFailure = closeFailure;
    }

    catchPermissionStatusCamara() {
        Alert.alert(
            this.titlePermissionCamera,
            this.descriptionPermissionCamera,
            [
                { text: this.cancelPermission, style: 'cancel' },
                { text: this.settingPermission, onPress: () => Linking.openSettings() },
            ],
            { cancelable: false }
        );
    }

    catchPermissionStatusPhotos() {
        Alert.alert(
            this.titlePermissionPhotos,
            this.descriptionPermissionPhotos,
            [
                { text: this.cancelPermission, style: 'cancel' },
                { text: this.settingPermission, onPress: () => Linking.openSettings() },
            ],
            { cancelable: false }
        );
    }

    // The button is named here: without one Android's alert falls back to an English «OK».
    alertFailure() {
        Alert.alert(this.titleFailure, this.descriptionFailure, [{ text: this.closeFailure }]);
    }

    /** The asset `launcher` picked, or null once the user has been told why there is none. */
    launch(launcher, options, alertPermission) {
        return launcher({ ...DEFAULT_OPTIONS, ...options })
            .then((response) => {
                if (response.didCancel) return null;
                if (response.errorCode === PERMISSION_ERROR) {
                    alertPermission();
                    return null;
                }
                if (response.errorCode) {
                    this.alertFailure();
                    return null;
                }
                return response.assets?.[0] ?? null;
            })
            .catch(() => {
                this.alertFailure();
                return null;
            });
    }

    takePhoto(options) {
        return checkAndAskForPermissionCamara().then(
            () => this.launch(launchCamera, options, () => this.catchPermissionStatusCamara()),
            (status) => {
                if (PERMISSION_REFUSED.includes(status)) this.catchPermissionStatusCamara();
                else this.alertFailure();
                return null;
            }
        );
    }

    // No permission is asked: react-native-image-picker 8 opens Android's Photo Picker and iOS's PHPicker, which run
    // outside the app and hand back only what the user picks. Asking for the library permission blocked the pick where
    // it cannot be granted: Android 13+ (the app declares no READ_EXTERNAL_STORAGE) and iOS limited access. The picker
    // still reports `permission` where its platform checks one (iOS with `includeExtra`).
    chooseFromLibrary(options) {
        return this.launch(launchImageLibrary, options, () => this.catchPermissionStatusPhotos());
    }

    // No permission either: the system's document picker (native) and the browser's file chooser (web) run outside
    // the app and hand back only the file the user picks (./pickPdf.js).
    choosePdf() {
        return pickPdf().catch(() => {
            this.alertFailure();
            return null;
        });
    }
}

export default ImagePickerAPI;
