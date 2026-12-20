jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { LayoutContext, NO_LAYOUT } from '../../Layout/LayoutContext';
import { localized, setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import PhotoGallery from '../PhotoGallery';
import PhotoGalleryFrame from '../PhotoGalleryFrame';
import PhotoGalleryItem from '../PhotoGalleryItem';
import PhotoGalleryMainImage from '../PhotoGalleryMainImage';
import ImageKitPlaceholderImage from '../../ImageKitPlaceholderImage/ImageKitPlaceholderImage';
import BlurPlaceholder from '../../ImageKitPlaceholderImage/BlurPlaceholder';
import { IMAGE_SIZE } from '../../utils';

// The main photo is fetched at the width its frame is shown at (in a pane that is narrower than the window), cut to
// its kind's shape for the window's size class (utils galleryAspectRatio), by ImageKit's SDK at 2×, rounded up to its
// next breakpoint.

jest.useFakeTimers();

const INITIAL_WINDOW = Dimensions.get('window');

const setWindow = (width) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height: 1000 } });
    });

const mounted = [];

// The frame takes its width before the first paint (Layout `useLayoutWidth`); a renderer with no layout, as this one,
// gives it its parents' width, which the tests set (as StateFlow's and DocumentCovers'). Inside a body, so the gallery's
// container adds no margin and the frame is exactly that width.
const withWidth = (element, width) => (
    <Provider theme={appTheme}>
        <LayoutContext.Provider value={{ ...NO_LAYOUT, width, inBody: true }}>{element}</LayoutContext.Provider>
    </Provider>
);

const render = (element, width = null) => {
    let tree;
    act(() => {
        tree = renderer.create(withWidth(element, width));
    });
    tree.shown = { element, width };
    mounted.push(tree);
    return tree;
};

// Another element in the same tree, at the width its parents give now.
const show = (tree, element) => {
    tree.shown = { ...tree.shown, element };
    act(() => tree.update(withWidth(element, tree.shown.width)));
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

// The frame's parents give it `width` (a pane's, a resized window's).
const measure = (tree, width) => {
    tree.shown = { ...tree.shown, width };
    act(() => tree.update(withWidth(tree.shown.element, width)));
};

describe('PhotoGallery', () => {
    // Drawn with its page, never a frame later (2026-12-05: the store's photo came 2 frames after it, waiting for its
    // frame's onLayout).
    it('draws the photo in its first render, at the width its frame is given', () => {
        setWindow(412);
        const tree = render(<PhotoGallery photos={['stores/a.jpg']} showNav={false} kind="store" />, 412);

        const [image] = tree.root.findAllByType(PhotoGalleryMainImage);
        // 412 dp × 2 = 824 px, ImageKit's 828: the store's shape first, then scaled down, never up.
        expect(image.props.uri).toMatch(/\/stores\/a\.jpg\?tr=ar-16-9,fo-auto,q-80,f-\w+:w-828,c-at_max$/);
        // Its placeholder: the same crop 40 px wide (a large image; m3.material.io's thumbnails').
        expect(image.props.lqipUri).toMatch(/\?tr=ar-16-9,fo-auto,q-80,f-\w+:w-40$/);
    });

    // The page's main photo (a store's, owner 2026-12-04) loads at once and first (web.dev «Optimize LCP»); any other
    // lazily, as m3.material.io's thumbnails.
    it("loads a page's main photo at once and first, any other lazily", () => {
        setWindow(412);
        const photoOf = (element) => {
            const tree = render(element);
            measure(tree, 412);
            return tree.root.findByType(ImageKitPlaceholderImage);
        };
        const main = photoOf(<PhotoGallery photos={['stores/a.jpg']} showNav={false} kind="store" priority />);
        expect(main.props).toEqual(expect.objectContaining({ loading: 'eager', fetchPriority: 'high' }));

        const other = photoOf(<PhotoGallery photos={['stores/a.jpg']} showNav={false} kind="store" />);
        expect(other.props.loading).toBeUndefined();
        expect(other.props.fetchPriority).toBeUndefined();
    });

    // From a medium window up a store's photo is 2:1 (owner, 2026-12-02: the samples' featured block, MD3's widest
    // hero), fetched cut to that same shape, so it no longer fills most of the window's height.
    it("widens a store's photo to 2:1 from a medium window up, frame and fetch alike", () => {
        setWindow(1433);
        const tree = render(<PhotoGallery photos={['stores/a.jpg']} showNav={false} kind="store" />);
        measure(tree, 729);

        const [image] = tree.root.findAllByType(PhotoGalleryMainImage);
        expect(image.props.uri).toMatch(/\/stores\/a\.jpg\?tr=ar-2-1,fo-auto,q-80,f-\w+:w-1920,c-at_max$/);
        expect(image.props.lqipUri).toMatch(/\?tr=ar-2-1,fo-auto,q-80,f-\w+:w-40$/);
        expect(image.props.style).toEqual({ height: 364.5 });
        expect(StyleSheet.flatten(bandOf(tree).props.style).aspectRatio).toBe(2);
    });

    it('fetches again only when the frame grows past an ImageKit width', () => {
        const tree = render(<PhotoGallery photos={['stores/a.jpg']} showNav={false} kind="store" />);
        measure(tree, 412);
        measure(tree, 413.6);
        expect(tree.root.findAllByType(PhotoGalleryMainImage)[0].props.uri).toContain(':w-828,');

        measure(tree, 700.4);
        expect(tree.root.findAllByType(PhotoGalleryMainImage)[0].props.uri).toContain(':w-1920,');
    });

    // A reused gallery (the product pane showing the next product) opens another product's photos on the first one;
    // the same photos sent again (the product's answer after its row) keep the customer's choice (owner, 2026-12-04).
    it("opens another product's photos on the first, and keeps the choice for the same photos", () => {
        const gallery = (photos) => <PhotoGallery photos={photos} kind="product" />;
        const productA = [{ path: 'products/a1.jpg' }, { path: 'products/a2.jpg' }, { path: 'products/a3.jpg' }];
        const tree = render(<PhotoGallery photos={productA} kind="product" />);
        measure(tree, 360);
        const mainUri = () => tree.root.findByType(PhotoGalleryMainImage).props.uri;
        // One pressable per thumbnail (a thumbnail's label, «Photo n of N», is on each layer of its touchable).
        const thumbnail = (index) =>
            tree.root.findAll(
                (node) =>
                    typeof node.props.onPress === 'function' &&
                    node.props.accessibilityLabel === localized('global.photoOf', { index, count: 3 })
            )[0];

        act(() => thumbnail(3).props.onPress());
        expect(mainUri()).toContain('/products/a3.jpg?');

        show(tree, gallery(productA.map((photo) => ({ ...photo }))));
        expect(mainUri()).toContain('/products/a3.jpg?');

        const productB = [{ path: 'products/b1.jpg' }, { path: 'products/b2.jpg' }, { path: 'products/b3.jpg' }];
        show(tree, gallery(productB));
        expect(mainUri()).toContain('/products/b1.jpg?');
    });

    // A product's photo whole in the frame's shape, padded white (contain: owner decision O1), at 85.
    it("frames a product's photo whole at its aspect ratio, as tall as its shape", () => {
        const tree = render(
            <PhotoGallery photos={['products/a.jpg']} showNav={false} kind="product" accessibilityLabel="Soup" />
        );
        measure(tree, 360);

        const [image] = tree.root.findAllByType(PhotoGalleryMainImage);
        expect(image.props.uri).toMatch(/\?tr=ar-3-2,cm-pad_resize,bg-FFFFFF,q-85,f-\w+:w-750,c-at_max$/);
        expect(image.props.uri).not.toMatch(/q-100|lo-true|dpr-/);
        expect(image.props.lqipUri).toMatch(/\?tr=ar-3-2,cm-pad_resize,bg-FFFFFF,q-85,f-\w+:w-40$/);
        // 3:2, its menu card's shape (owner, 2026-12-04).
        expect(image.props.style).toEqual({ height: 240 });
        // Named by the product (REV 3 §5 product.hero).
        expect(image.props.accessibilityLabel).toBe('Soup');
    });

    // A frame with a border (ProductView's) holds the photo inside it: as tall as the frame less the border, its corner
    // the border's inner one, carried by the loading placeholder too, so it is not drawn square under the frame's
    // rounded corner while it loads (owner, 2026-12-04).
    it("fits the photo and its placeholder inside the frame's border, with the border's inner corner", () => {
        const tree = render(
            <PhotoGalleryFrame photo="products/a.jpg" kind="product" style={{ borderRadius: 16, borderWidth: 1 }} />
        );
        measure(tree, 360);

        const image = tree.root.findByType(PhotoGalleryMainImage);
        expect(image.props.style).toEqual({ height: 238 });
        expect(tree.root.findByType(BlurPlaceholder).props.borderRadius).toBe(15);
    });

    // A store's photo a gallery received as `[undefined]` (a store without one) is not drawn.
    it('draws nothing for a missing photo', () => {
        const tree = render(<PhotoGallery photos={[undefined]} showNav={false} kind="store" />);
        expect(bandOf(tree)).toBeUndefined();
    });

    // A reused frame (the product pane showing the next product) draws a new image for another photo, so the previous
    // photo is not left on screen until the new one loads; a resized frame keeps its image (owner, 2026-12-04).
    it('draws a new image for another photo and keeps it when the frame resizes', () => {
        const frame = (photo) => <PhotoGalleryFrame photo={photo} kind="product" />;
        const tree = render(<PhotoGalleryFrame photo="products/a.jpg" kind="product" />);
        measure(tree, 360);
        const first = tree.root.findByType(PhotoGalleryMainImage);

        measure(tree, 400);
        expect(tree.root.findByType(PhotoGalleryMainImage)).toBe(first);

        show(tree, frame('products/b.jpg'));
        const next = tree.root.findByType(PhotoGalleryMainImage);
        expect(next).not.toBe(first);
        expect(next.props.uri).toContain('/products/b.jpg?');
    });

    // The store's own gallery (DraggablePhotoGallery) frames a photo it just picked, not yet in ImageKit, as it is.
    it('frames a photo just picked as it is, in the same shape', () => {
        const tree = render(<PhotoGalleryFrame photo={{ uri: 'file:///picked.jpg' }} kind="product" />);
        measure(tree, 360);

        const [image] = tree.root.findAllByType(PhotoGalleryMainImage);
        expect(image.props.uri).toBe('file:///picked.jpg');
        // 3:2, a product's shape (owner, 2026-12-04).
        expect(image.props.style).toEqual({ height: 240 });
    });

    // A thumbnail: square, the whole photo, at the size it is drawn (56 × 2 = 112 px, ImageKit's 128), with its 40 px
    // placeholder as every public photo (owner, 2026-12-04), named by its place among the photos.
    it('fetches its thumbnails square and whole at the size they are drawn', () => {
        const tree = render(<PhotoGallery photos={['products/a.jpg', 'products/b.jpg']} kind="product" />);

        const thumbnails = tree.root.findAllByType(PhotoGalleryItem);
        expect(thumbnails).toHaveLength(2);
        expect(thumbnails[1].props.uri).toMatch(/\?tr=ar-1-1,cm-pad_resize,bg-FFFFFF,q-85,f-\w+:w-128,c-at_max$/);
        expect(thumbnails[1].props.lqipUri).toMatch(/\?tr=ar-1-1,cm-pad_resize,bg-FFFFFF,q-85,f-\w+:w-40$/);
        const labels = tree.root
            .findAll((node) => typeof node.type === 'string' && node.props.accessibilityRole === 'button')
            .map((node) => node.props.accessibilityLabel);
        expect(labels).toEqual(['Photo 1 of 2', 'Photo 2 of 2']);
        // An MD3 carousel's small item at its largest, 56 dp.
        expect(IMAGE_SIZE.galleryThumbnail).toBe(56);
    });

    it('draws nothing without photos', () => {
        const tree = render(<PhotoGallery photos={[]} kind="store" />);
        expect(bandOf(tree)).toBeUndefined();
    });
});

// daxir-qa #419: WHATWG HTML, the `button` element's content model: «there must be no interactive content
// descendant». The editable gallery's thumbnail is a button; its remove control may not be inside it.
describe('DraggablePhotoGallery', () => {
    const DraggablePhotoGallery = require('../DraggablePhotoGallery').default;
    // daxir-qa #419: the draggable list needs the gesture handler's root, as an app mounts it.
    const { GestureHandlerRootView } = require('react-native-gesture-handler');

    it('#419: no control with the button role sits inside another', () => {
        const tree = render(
            <GestureHandlerRootView>
                <DraggablePhotoGallery photos={['stores/a.jpg', 'stores/b.jpg']} onChange={() => {}} kind="store" />
            </GestureHandlerRootView>
        );
        const isButton = (node) => typeof node.type === 'string' && node.props.accessibilityRole === 'button';
        const buttons = tree.root.findAll(isButton);
        expect(buttons.length).toBeGreaterThan(0);
        const nested = buttons.filter((outer) => outer.findAll((node) => node !== outer && isButton(node)).length > 0);
        expect(nested.map((node) => node.props.accessibilityLabel)).toEqual([]);
    });
});
