import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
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

    it('adds any other photo as it is', () => {
        expect(pick({ kind: 'store' })).toEqual([PICKED]);
    });
});
