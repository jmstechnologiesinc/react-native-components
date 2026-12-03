jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import PhotoGallery from '../../PhotoGallery/PhotoGallery';
import PhotoGalleryMainImage from '../../PhotoGallery/PhotoGalleryMainImage';
import VendorView from '../VendorView';

// The store's header: its main photo alone, as on its card, fetched from ImageKit at the frame's width.

const mounted = [];
const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    mounted.push(tree);
    return tree;
};
const measureFrame = (tree, width) =>
    act(() =>
        tree.root
            .findAll((node) => node.props.testID === 'photo-gallery-band' && node.props.onLayout)[0]
            .props.onLayout({ nativeEvent: { layout: { width } } })
    );

beforeAll(() => setI18nConfig());
afterEach(() => act(() => mounted.splice(0).forEach((tree) => tree.unmount())));

describe('VendorView', () => {
    it("shows the store's main photo of its photos, from ImageKit", () => {
        const tree = render(<VendorView title="Store" photos={['vendors/a.jpg', 'vendors/b.jpg']} />);
        // The store's photos, its first one heading it in a store's frame.
        expect(tree.root.findByType(PhotoGallery).props).toMatchObject({
            photos: ['vendors/a.jpg', 'vendors/b.jpg'],
            kind: 'store',
        });
        measureFrame(tree, 400);
        // Jest's window is 750 wide, a medium one: a store's frame there is 2:1 (owner, 2026-12-02).
        expect(tree.root.findByType(PhotoGalleryMainImage).props.uri).toMatch(/\/vendors\/a\.jpg\?tr=ar-2-1,/);
    });

    it('draws no photo for a store without one', () => {
        const tree = render(<VendorView title="Store" photos={[]} />);
        expect(tree.root.findAll((node) => node.props.testID === 'photo-gallery-band')).toHaveLength(0);
        expect(tree.root.findAllByType(PhotoGalleryMainImage)).toHaveLength(0);
    });
});
