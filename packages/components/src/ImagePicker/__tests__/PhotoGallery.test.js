import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { HelperText, Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import { PHOTO_MAX_BYTES } from '../ImagePickerAPI';
import PhotoGallery from '../PhotoGallery';

// The picker and the draggable thumbnails are native; stand-ins keep what the gallery hands them.
jest.mock('../ImagePickerAvatar', () => () => null);
jest.mock('../../PhotoGallery/DraggablePhotoGallery', () => ({
    __esModule: true,
    ...jest.requireActual('../../PhotoGallery/DraggablePhotoGallery'),
    default: () => null,
}));

const ImagePickerAvatar = require('../ImagePickerAvatar');

// A photo the picker returns, larger than the server's minimum (PHOTO_MIN_SIDE).
const PICKED = { uri: 'file:///dish.jpg', width: 1200, height: 900 };

const pick = (props) => {
    const onChange = jest.fn();
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <PhotoGallery photos={[]} onChange={onChange} {...props} />
            </Provider>
        );
    });
    act(() => tree.root.findByType(ImagePickerAvatar).props.onChange(PICKED));
    act(() => tree.unmount());
    return onChange.mock.calls[0][0];
};

describe('ImagePicker.PhotoGallery', () => {
    it('adds a product photo with the options the save requires, food when the store says so', () => {
        expect(pick({ kind: 'product', defaultPhotoKind: 'food' })).toEqual([
            { ...PICKED, kind: 'food', removeBackground: false },
        ]);
        expect(pick({ kind: 'product' })).toEqual([{ ...PICKED, kind: 'item', removeBackground: false }]);
    });

    it('says «Changed» in the line of its help, never in one more', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <PhotoGallery photos={[]} onChange={() => {}} highlighted />
                </Provider>
            );
        });
        expect(tree.root.findAllByType(HelperText)).toHaveLength(1);
        expect(JSON.stringify(tree.toJSON()).match(/global\.changed|"Changed"/g)).toHaveLength(1);
        act(() => tree.unmount());
    });

    it('adds any other photo as it is', () => {
        expect(pick({ kind: 'store' })).toEqual([PICKED]);
    });

    // daxir-qa #154 (sheet B26): the server takes a photo under PHOTO_MAX_BYTES only; above it the upload is refused
    // as `storage/unauthorized`, which says nothing of the size. The gallery says it first, with its requirement.
    const pickOf = (photo, props) => {
        const onChange = jest.fn();
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <PhotoGallery photos={[]} onChange={onChange} {...props} />
                </Provider>
            );
        });
        act(() => tree.root.findByType(ImagePickerAvatar).props.onChange(photo));
        const { type: helperType, role, children } = tree.root.findByType(HelperText).props;
        act(() => tree.unmount());
        return { onChange, helperType, role, text: JSON.stringify(children) };
    };

    it.each(['product', 'store'])(
        '#154: a %s photo of 10 MiB or more is not added, its requirement shown as the error',
        (kind) => {
            const { onChange, helperType, role } = pickOf({ ...PICKED, fileSize: PHOTO_MAX_BYTES }, { kind });
            expect(onChange).not.toHaveBeenCalled();
            expect(helperType).toBe('error');
            // Announced as it appears, as every error line of a form (FieldSupportingText).
            expect(role).toBe('alert');
        }
    );

    it('#154: a photo under 10 MiB, or of a size the picker does not tell, is added', () => {
        expect(pickOf({ ...PICKED, fileSize: PHOTO_MAX_BYTES - 1 }).onChange).toHaveBeenCalled();
        const unknown = pickOf(PICKED, { kind: 'store' });
        expect(unknown.onChange).toHaveBeenCalledWith([PICKED]);
        expect(unknown.helperType).toBe('info');
    });

    // daxir-qa #498: what the web picker hands for an image the browser cannot open (react-native-image-picker web.ts).
    it.each(['product', 'store'])('#498: a %s file that cannot be opened is not added, and says so', (kind) => {
        const unreadable = { uri: 'data:image/heic;base64,AAAA', width: 0, height: 0 };
        const { onChange, helperType, role, text } = pickOf(unreadable, { kind });
        expect(onChange).not.toHaveBeenCalled();
        expect([helperType, role]).toEqual(['error', 'alert']);
        // The text is the host's (appTranslations.js); here, with no host, its key.
        expect(text).toContain('photoUnreadable');
    });
});
