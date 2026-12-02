jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import PhotoGallery from '../PhotoGallery';
import PhotoGalleryFrame from '../PhotoGalleryFrame';
import PhotoGalleryItem from '../PhotoGalleryItem';
import PhotoGalleryMainImage from '../PhotoGalleryMainImage';
import { ASPECT_RATIO, IMAGE_SIZE } from '../../utils';

// The main photo is fetched at the width its frame is shown at (in a pane that is narrower than the window), cropped to
// the frame's shape, in the device's pixels rounded up to ImageKit's next width (Jest's PixelRatio is 2).

const PRODUCT = ASPECT_RATIO.product;
const STORE = ASPECT_RATIO.store;

jest.useFakeTimers();

const mounted = [];

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    mounted.push(tree);
    return tree;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
});

beforeAll(() => setI18nConfig());

const bandOf = (tree) =>
    tree.root.findAll((node) => typeof node.type === 'string' && node.props.testID === 'photo-gallery-band')[0];

const measure = (tree, width) =>
    act(() => bandOf(tree).props.onLayout({ nativeEvent: { layout: { width, height: 195 } } }));

describe('PhotoGallery', () => {
    it('fetches nothing until its frame is measured, then the photo at the frame width', () => {
        const tree = render(<PhotoGallery photos={['stores/a.jpg']} showNav={false} aspectRatio={STORE} />);
        expect(tree.root.findAllByType(PhotoGalleryMainImage)).toHaveLength(0);

        measure(tree, 412);
        const [image] = tree.root.findAllByType(PhotoGalleryMainImage);
        // 412 dp × 2 = 824 px, ImageKit's 828: the store's shape first, then scaled down, never up.
        expect(image.props.uri).toMatch(/\/stores\/a\.jpg\?tr=ar-16-9,fo-auto,q-80,f-\w+:w-828,c-at_max$/);
        // Its placeholder: the same crop at quality 10, blurred (a large image).
        expect(image.props.lqipUri).toMatch(/\?tr=ar-16-9,fo-auto,q-80,f-\w+:q-10,bl-90:w-828,c-at_max$/);
    });

    it('fetches again only when the frame grows past an ImageKit width', () => {
        const tree = render(<PhotoGallery photos={['stores/a.jpg']} showNav={false} aspectRatio={STORE} />);
        measure(tree, 412);
        measure(tree, 413.6);
        expect(tree.root.findAllByType(PhotoGalleryMainImage)[0].props.uri).toContain(':w-828,');

        measure(tree, 700.4);
        expect(tree.root.findAllByType(PhotoGalleryMainImage)[0].props.uri).toContain(':w-1920,');
    });

    it('keeps its photo while hidden, its frame measured at 0', () => {
        const tree = render(<PhotoGallery photos={['stores/a.jpg']} showNav={false} aspectRatio={STORE} />);
        measure(tree, 412);
        measure(tree, 0);

        const [image] = tree.root.findAllByType(PhotoGalleryMainImage);
        expect(image.props.uri).toContain(':w-828,');
    });

    // A product's photo whole in the frame's shape, padded transparent over the frame's surface (contain: the owner's
    // default, 2026-12-02), at 85.
    it("frames a product's photo whole at its aspect ratio, as tall as its shape", () => {
        const tree = render(
            <PhotoGallery photos={['products/a.jpg']} showNav={false} aspectRatio={PRODUCT} accessibilityLabel="Soup" />
        );
        measure(tree, 360);

        const [image] = tree.root.findAllByType(PhotoGalleryMainImage);
        expect(image.props.uri).toMatch(/\?tr=ar-1-1,cm-pad_resize,bg-FFFFFF00,q-85,f-\w+:w-750,c-at_max$/);
        expect(image.props.uri).not.toMatch(/q-100|lo-true|dpr-/);
        expect(image.props.lqipUri).toContain(':q-10,bl-90:w-750,c-at_max');
        expect(image.props.style).toEqual({ height: 360 });
        // Named by the product (REV 3 §5 product.hero).
        expect(image.props.accessibilityLabel).toBe('Soup');
    });

    // A store's photo a gallery received as `[undefined]` (a store without one) is not drawn.
    it('draws nothing for a missing photo', () => {
        const tree = render(<PhotoGallery photos={[undefined]} showNav={false} aspectRatio={STORE} />);
        expect(bandOf(tree)).toBeUndefined();
    });

    // The store's own gallery (DraggablePhotoGallery) frames a photo it just picked, not yet in ImageKit, as it is.
    it('frames a photo just picked as it is, in the same shape', () => {
        const tree = render(<PhotoGalleryFrame photo={{ uri: 'file:///picked.jpg' }} aspectRatio={PRODUCT} />);
        measure(tree, 380);

        const [image] = tree.root.findAllByType(PhotoGalleryMainImage);
        expect(image.props.uri).toBe('file:///picked.jpg');
        expect(image.props.style).toEqual({ height: 380 });
    });

    // A thumbnail: square, the whole photo, at the size it is drawn (56 × 2 = 112 px, ImageKit's 128), no placeholder,
    // named by its place among the photos.
    it('fetches its thumbnails square and whole at the size they are drawn', () => {
        const tree = render(<PhotoGallery photos={['products/a.jpg', 'products/b.jpg']} aspectRatio={PRODUCT} />);

        const thumbnails = tree.root.findAllByType(PhotoGalleryItem);
        expect(thumbnails).toHaveLength(2);
        expect(thumbnails[1].props.uri).toMatch(/\?tr=ar-1-1,cm-pad_resize,bg-FFFFFF00,q-85,f-\w+:w-128,c-at_max$/);
        expect(thumbnails[1].props.lqipUri).toBeUndefined();
        const labels = tree.root
            .findAll((node) => typeof node.type === 'string' && node.props.accessibilityRole === 'button')
            .map((node) => node.props.accessibilityLabel);
        expect(labels).toEqual(['Photo 1 of 2', 'Photo 2 of 2']);
        // An MD3 carousel's small item at its largest, 56 dp.
        expect(IMAGE_SIZE.galleryThumbnail).toBe(56);
    });

    it('draws nothing without photos', () => {
        const tree = render(<PhotoGallery photos={[]} aspectRatio={STORE} />);
        expect(bandOf(tree)).toBeUndefined();
    });
});
