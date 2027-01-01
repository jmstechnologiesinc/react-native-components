import { Buffer } from 'buffer';
import { Alert, Linking } from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { PERMISSIONS, RESULTS, request } from 'react-native-permissions';

import ImagePickerAPI, { PHOTO_MAX_BYTES, isFileReadable, isPhotoSmallEnough } from '../ImagePickerAPI';

// Both are native modules. The permissions library publishes its own jest mock (every request granted unless a test
// says otherwise); the picker publishes none, so its two launchers are stand-ins that answer what a test gives them.
jest.mock('react-native-permissions', () => require('react-native-permissions/mock'));
jest.mock('react-native-image-picker', () => ({ launchCamera: jest.fn(), launchImageLibrary: jest.fn() }));

const LABELS = {
    titlePermissionCamera: 'Camera permission denied',
    titlePermissionPhotos: 'Allow access to photos',
    descriptionPermissionCamera: 'Enable the camera permission',
    descriptionPermissionPhotos: 'Enable the photos permission',
    cancelPermission: 'Cancel',
    settingPermission: 'Go to settings',
    titleFailure: 'Something went wrong',
    descriptionFailure: 'Please try again later.',
    closeFailure: 'Close',
};
const ASSET = { uri: 'file:///photo.jpg', base64: 'photo' };
const DEFAULTS = { mediaType: 'photo', quality: 1, includeBase64: true };

const picker = () => new ImagePickerAPI(LABELS);

let alert;
beforeEach(() => {
    jest.clearAllMocks();
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    launchCamera.mockResolvedValue({ assets: [ASSET] });
    launchImageLibrary.mockResolvedValue({ assets: [ASSET] });
});

afterEach(() => alert.mockRestore());

describe('ImagePickerAPI.chooseFromLibrary', () => {
    it('opens the library without asking for any permission, and resolves the photo picked', async () => {
        await expect(picker().chooseFromLibrary()).resolves.toBe(ASSET);
        expect(request).not.toHaveBeenCalled();
        expect(launchImageLibrary).toHaveBeenCalledWith(DEFAULTS);
        expect(Alert.alert).not.toHaveBeenCalled();
    });

    it("lays the caller's capture options over the defaults", async () => {
        const options = { maxWidth: 5120, maxHeight: 5120, assetRepresentationMode: 'compatible' };
        await picker().chooseFromLibrary(options);
        expect(launchImageLibrary).toHaveBeenCalledWith({ ...DEFAULTS, ...options });
    });

    it('resolves nothing, and says nothing, when the pick is cancelled', async () => {
        launchImageLibrary.mockResolvedValue({ didCancel: true });
        await expect(picker().chooseFromLibrary()).resolves.toBeNull();
        expect(Alert.alert).not.toHaveBeenCalled();
    });

    it("shows the photos permission alert only for the picker's permission error", async () => {
        launchImageLibrary.mockResolvedValue({ errorCode: 'permission' });
        await expect(picker().chooseFromLibrary()).resolves.toBeNull();
        expect(Alert.alert).toHaveBeenCalledWith(
            LABELS.titlePermissionPhotos,
            LABELS.descriptionPermissionPhotos,
            expect.any(Array),
            { cancelable: false }
        );
    });

    it('shows the generic failure when the library cannot open', async () => {
        launchImageLibrary.mockResolvedValue({ errorCode: 'others', errorMessage: 'Activity error' });
        await expect(picker().chooseFromLibrary()).resolves.toBeNull();
        expect(Alert.alert).toHaveBeenCalledWith(LABELS.titleFailure, LABELS.descriptionFailure, [
            { text: LABELS.closeFailure },
        ]);
    });

    it('resolves nothing, after the generic failure, when the launcher itself throws', async () => {
        launchImageLibrary.mockRejectedValue(new Error('no native module'));
        await expect(picker().chooseFromLibrary()).resolves.toBeNull();
        expect(Alert.alert).toHaveBeenCalledWith(LABELS.titleFailure, LABELS.descriptionFailure, expect.any(Array));
    });
});

describe('ImagePickerAPI.takePhoto', () => {
    it('asks for the camera permission, then takes the photo with the capture options', async () => {
        const options = { maxWidth: 5120, maxHeight: 5120, conversionQuality: 1 };
        await expect(picker().takePhoto(options)).resolves.toBe(ASSET);
        expect(request).toHaveBeenCalledWith(PERMISSIONS.IOS.CAMERA);
        expect(launchCamera).toHaveBeenCalledWith({ ...DEFAULTS, ...options });
    });

    it.each([RESULTS.DENIED, RESULTS.BLOCKED])(
        'shows the camera permission alert, with a way to Settings, when the permission is %s',
        async (status) => {
            request.mockResolvedValueOnce(status);
            const openSettings = jest.spyOn(Linking, 'openSettings').mockImplementation(() => Promise.resolve());
            await expect(picker().takePhoto()).resolves.toBeNull();
            expect(launchCamera).not.toHaveBeenCalled();
            const [title, description, buttons] = Alert.alert.mock.calls[0];
            expect([title, description]).toEqual([LABELS.titlePermissionCamera, LABELS.descriptionPermissionCamera]);
            expect(buttons.map(({ text }) => text)).toEqual([LABELS.cancelPermission, LABELS.settingPermission]);
            buttons[1].onPress();
            expect(openSettings).toHaveBeenCalled();
            openSettings.mockRestore();
        }
    );

    it('shows the generic failure, not the permission alert, when the device has no camera', async () => {
        request.mockResolvedValueOnce(RESULTS.UNAVAILABLE);
        await expect(picker().takePhoto()).resolves.toBeNull();
        expect(Alert.alert).toHaveBeenCalledWith(LABELS.titleFailure, LABELS.descriptionFailure, expect.any(Array));
    });

    it('shows the generic failure for the camera_unavailable error code', async () => {
        launchCamera.mockResolvedValue({ errorCode: 'camera_unavailable' });
        await expect(picker().takePhoto()).resolves.toBeNull();
        expect(Alert.alert).toHaveBeenCalledTimes(1);
        expect(Alert.alert).toHaveBeenCalledWith(LABELS.titleFailure, LABELS.descriptionFailure, expect.any(Array));
    });

    it('resolves nothing, and says nothing, when the photo is cancelled', async () => {
        launchCamera.mockResolvedValue({ didCancel: true });
        await expect(picker().takePhoto()).resolves.toBeNull();
        expect(Alert.alert).not.toHaveBeenCalled();
    });
});

// The document picker's native module is the library's own jest setup (jest.config.js); its answers are steered here
// per case. The local copy is read with the platform's fetch and FileReader, which the phone has and Node lacks: they
// are stand-ins that read the given bytes.
describe('ImagePickerAPI.choosePdf', () => {
    // The module the library's setup mocks; its package `exports` name only the entry and package.json.
    const { NativeDocumentPicker } = require(require('path').join(
        require('path').dirname(require.resolve('@react-native-documents/picker/package.json')),
        'lib/module/spec/NativeDocumentPicker'
    ));
    const PDF_BYTES = '%PDF-1.4 test';
    let fetchSpy;
    beforeEach(() => {
        fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({ blob: async () => PDF_BYTES });
        global.FileReader = class {
            readAsDataURL(blob) {
                this.result = `data:application/pdf;base64,${Buffer.from(blob).toString('base64')}`;
                this.onload();
            }
        };
    });
    afterEach(() => {
        fetchSpy.mockRestore();
        delete global.FileReader;
    });

    it('picks one PDF, copies it into the caches and resolves it shaped like a photo, with its base64', async () => {
        await expect(picker().choosePdf()).resolves.toEqual({
            uri: 'file:///mock/uri/mockName.pdf',
            base64: Buffer.from(PDF_BYTES).toString('base64'),
            type: 'application/pdf',
            fileName: 'mockName.pdf',
            fileSize: 1234,
        });
        expect(NativeDocumentPicker.pick).toHaveBeenCalledWith(expect.objectContaining({ allowMultiSelection: false }));
        expect(NativeDocumentPicker.keepLocalCopy).toHaveBeenCalledWith(
            expect.objectContaining({ destination: 'cachesDirectory' })
        );
        expect(fetchSpy).toHaveBeenCalledWith('file:///mock/uri/mockName.pdf');
        expect(request).not.toHaveBeenCalled();
        expect(Alert.alert).not.toHaveBeenCalled();
    });

    it('resolves nothing, and says nothing, when the user closes the picker', async () => {
        NativeDocumentPicker.pick.mockRejectedValueOnce(
            Object.assign(new Error('cancelled'), { code: 'OPERATION_CANCELED' })
        );
        await expect(picker().choosePdf()).resolves.toBeNull();
        expect(Alert.alert).not.toHaveBeenCalled();
    });

    it('shows the generic failure when the file cannot be copied', async () => {
        NativeDocumentPicker.keepLocalCopy.mockResolvedValueOnce([
            { status: 'error', sourceUri: 'content://x', copyError: 'no space' },
        ]);
        await expect(picker().choosePdf()).resolves.toBeNull();
        expect(Alert.alert).toHaveBeenCalledWith(LABELS.titleFailure, LABELS.descriptionFailure, expect.any(Array));
    });
});

describe('isPhotoSmallEnough', () => {
    // The web picker's asset: the file as a base64 data URL, no `fileSize` (react-native-image-picker web.ts readFile).
    const webAsset = (bytes) => ({
        uri: `data:image/png;base64,${Buffer.alloc(bytes).toString('base64')}`,
        width: 1200,
        height: 1200,
    });

    it('#154: refuses a photo of 10 MiB, the size storage.rules refuses, and takes one byte less', () => {
        expect(PHOTO_MAX_BYTES).toBe(10 * 1024 * 1024);
        expect(isPhotoSmallEnough({ ...ASSET, fileSize: PHOTO_MAX_BYTES })).toBe(false);
        expect(isPhotoSmallEnough({ ...ASSET, fileSize: PHOTO_MAX_BYTES - 1 })).toBe(true);
    });

    it('#154: on the web, tells the size from the data URL the picker hands, every padding included', () => {
        expect(isPhotoSmallEnough(webAsset(PHOTO_MAX_BYTES))).toBe(false);
        expect(isPhotoSmallEnough(webAsset(PHOTO_MAX_BYTES - 1))).toBe(true);
        expect(isPhotoSmallEnough(webAsset(PHOTO_MAX_BYTES - 2))).toBe(true);
        expect(isPhotoSmallEnough(webAsset(PHOTO_MAX_BYTES + 1))).toBe(false);
    });

    it('#154: leaves to the server a photo whose size the picker did not report', () => {
        expect(isPhotoSmallEnough(ASSET)).toBe(true);
        expect(isPhotoSmallEnough({ uri: 'blob:https://stg.daxir.com/1' })).toBe(true);
        expect(isPhotoSmallEnough(undefined)).toBe(true);
    });
});

describe('isFileReadable', () => {
    // The web picker's two answers (react-native-image-picker web.ts readFile): an image the browser opened, with its
    // content only when asked for it, and one it could not open (`returnRaw`), whatever was asked.
    const opened = { uri: 'data:image/jpeg;base64,AAAA', width: 1200, height: 900 };
    const unopened = { uri: 'data:image/heic;base64,AAAA', width: 0, height: 0 };

    it('#498: refuses what the browser could not open, for a document and for a photo alike', () => {
        expect(isFileReadable(unopened)).toBe(false);
    });

    it('#498: refuses a file whose content was asked for and did not come, and an empty one', () => {
        expect(isFileReadable({ ...opened, base64: null })).toBe(false);
        expect(isFileReadable({ uri: 'blob:x', base64: '', type: 'application/pdf', fileSize: 0 })).toBe(false);
    });

    it('#498: takes a normal photo, with its content or without it, and a PDF, which reports no size', () => {
        expect(isFileReadable({ ...opened, base64: 'AAAA' })).toBe(true);
        expect(isFileReadable(opened)).toBe(true);
        expect(isFileReadable({ uri: 'file:///insurance.pdf', base64: 'JVBERi0=', type: 'application/pdf' })).toBe(true);
    });

    it('leaves to the server a file the picker says nothing of', () => {
        expect(isFileReadable({ uri: 'file:///photo.jpg' })).toBe(true);
    });
});
