jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { PixelRatio } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Avatar, Provider } from 'react-native-paper';

import { setI18nConfig } from '../Localization/Localization';
import OrderDriverAvatar from '../Order/OrderDriverAvatar';
import OrderHistoryOrderItem from '../Order/OrderHistoryOrderItem';
import { appTheme } from '../Theme/appTheme';
import { IMAGE_SIZE, imageKitAvatar, imageKitListImage, imageKitListImagelqip } from '../utils';

// The image profiles (REV 3 §5), built by ImageKit's SDK: the profile's crop first, then scaled down to the slot in the
// device's pixels rounded up to ImageKit's next width (Jest's PixelRatio is 2), never up.

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    return tree;
};

beforeAll(() => setI18nConfig());

describe('ImageKit profiles', () => {
    it('cuts a thumbnail square with the whole photo, at its slot, without a placeholder', () => {
        // 56 dp × 2 = 112 px, ImageKit's 128.
        expect(imageKitListImage('products/a.jpg')).toMatch(
            /\/products\/a\.jpg\?tr=ar-1-1,cm-pad_resize,bg-FFFFFF00,q-85,f-\w+:w-128,c-at_max$/
        );
        expect(imageKitListImagelqip('products/a.jpg')).toBeUndefined();
    });

    it("cuts a person's avatar around the face, with a margin, at its slot", () => {
        // A row's 40 dp × 2 = 80 px, ImageKit's 96; a profile's 150 dp × 2 = 300 px, its 384.
        expect(imageKitAvatar('users/u.jpg', IMAGE_SIZE.listAvatar)).toMatch(
            /\?tr=ar-1-1,fo-face,q-80,f-\w+:w-96,c-at_max$/
        );
        expect(imageKitAvatar('users/u.jpg')).toContain(':w-384,c-at_max');
    });

    it('never asks for lossless, quality 100 or a pixel ratio of its own', () => {
        [imageKitListImage('products/a.jpg'), imageKitAvatar('users/u.jpg')].forEach((uri) =>
            expect(uri).not.toMatch(/lo-true|q-100|dpr-|r-150/)
        );
    });

    it('caps the pixel ratio at 2, as ImageKit advises', () => {
        const pixelRatio = jest.spyOn(PixelRatio, 'get').mockReturnValue(3);
        // 56 dp at 3× would be 168 px (ImageKit's 256); capped at 2×, 112 px (its 128).
        expect(imageKitListImage('products/a.jpg')).toContain(':w-128,c-at_max');
        pixelRatio.mockRestore();
    });

    it('leaves the format to the browser on the web, and names one in an app', () => {
        expect(imageKitListImage('products/a.jpg')).toMatch(/,f-(avif|webp):/);
        jest.isolateModules(() => {
            const { Platform } = require('react-native');
            const os = Platform.OS;
            Platform.OS = 'web';
            const web = require('../utils');
            expect(web.imageKitListImage('products/a.jpg')).toMatch(/\?tr=ar-1-1,cm-pad_resize,bg-FFFFFF00,q-85:w-128/);
            Platform.OS = os;
        });
    });

    it('gives nothing without a photo, and a public photo as it is', () => {
        expect(imageKitListImage(undefined)).toBeUndefined();
        expect(imageKitListImage('')).toBeUndefined();
        expect(imageKitListImage(['a.jpg', 'b.jpg'])).toBeUndefined();
        expect(imageKitAvatar('https://example.com/u.jpg')).toBe('https://example.com/u.jpg');
    });
});

describe('list avatars', () => {
    it("draws an order's store as MD3's 40 dp list avatar, its photo whole, or its icon", () => {
        const withPhoto = render(<OrderHistoryOrderItem id="o1" title="Store" photo="vendors/a.jpg" />);
        const [image] = withPhoto.root.findAllByType(Avatar.Image);
        expect(image.props.size).toBe(40);
        expect(image.props.source.uri).toContain('?tr=ar-1-1,cm-pad_resize,bg-FFFFFF00,q-85,');

        const withoutPhoto = render(<OrderHistoryOrderItem id="o1" title="Store" />);
        expect(withoutPhoto.root.findAllByType(Avatar.Image)).toHaveLength(0);
        expect(withoutPhoto.root.findAllByType(Avatar.Icon)[0].props.size).toBe(40);
    });

    it("draws the driver as MD3's 40 dp list avatar, around the face", () => {
        const tree = render(<OrderDriverAvatar photo="drivers/d.jpg" formattedDriverName="Ana" />);
        const [image] = tree.root.findAllByType(Avatar.Image);
        expect(image.props.size).toBe(40);
        expect(image.props.source.uri).toContain('?tr=ar-1-1,fo-face,q-80,');
    });
});
