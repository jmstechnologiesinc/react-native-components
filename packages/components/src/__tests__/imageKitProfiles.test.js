jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider, Switch } from 'react-native-paper';

import DraggablePhotoGallery from '../PhotoGallery/DraggablePhotoGallery';
import { setI18nConfig } from '../Localization/Localization';
import { SIZE_CLASS } from '../Layout/metrics';
import {
    galleryAspectRatio,
    imageKitAvatar,
    imageKitAvatarLqip,
    imageKitCard,
    imageKitCardLqip,
    imageKitGalleryImage,
    imageKitGalleryImageLqip,
    imageKitGallerySource,
    imageKitLandingSource,
    imageKitListImage,
    imageKitListImagelqip,
    imageKitLogo,
    imageKitLogoLqip,
    imageKitStoreAvatar,
    imageKitStoreAvatarLqip,
} from '../utils';

// The image profiles of the plan (~/daxir/PLAN-IMAGENES-IMAGEKIT-MD3-2026-12-02.md §4, §0b): every URL is ImageKit's
// SDK chain, the photo cut to its shape first, then the slot's width at 2× rounded up to the SDK's breakpoint
// (100 dp → 256 px). Jest runs as iOS, which is delivered JPEG (O7).

const query = (uri) => decodeURIComponent(uri.split('?tr=')[1]);

describe('ImageKit profiles', () => {
    it('shows a product photo whole on white, at e-commerce quality', () => {
        const uri = imageKitListImage({ path: 'vendors/v/products/a.png', kind: 'item', removeBackground: false }, 100);
        expect(uri).toContain('/vendors/v/products/a.png?tr=');
        expect(query(uri)).toBe('ar-1-1,cm-pad_resize,bg-FFFFFF,q-85,f-jpg:w-256,c-at_max');
    });

    it('fills the frame with a food photo, cut around its subject', () => {
        const uri = imageKitGalleryImage({ path: 'vendors/v/products/a.png', kind: 'food' }, 100, 'product');
        // A product's gallery is 3:2, its menu card's shape (owner, 2026-12-04); its thumbnails stay square.
        expect(query(uri)).toBe('ar-3-2,fo-auto,q-85,f-jpg:w-256,c-at_max');
    });

    it('shows the cutout once the background is removed, the photo until then', () => {
        const photo = { path: 'vendors/v/products/a.png', kind: 'item', removeBackground: true };
        expect(imageKitListImage(photo, 100)).toContain('/vendors/v/products/a.png?');
        const cutout = { ...photo, cutoutPath: 'vendors/v/products/a-cutout.png' };
        expect(imageKitListImage(cutout, 100)).toContain('/vendors/v/products/a-cutout.png?');
    });

    it('shows a stored path (a photo saved before the options) as a whole product', () => {
        expect(query(imageKitListImage('vendors/v/products/a.png', 100))).toBe(
            'ar-1-1,cm-pad_resize,bg-FFFFFF,q-85,f-jpg:w-256,c-at_max'
        );
    });

    // The placeholder is the same cut 40 px wide, as m3.material.io's thumbnails' (owner, 2026-12-04: identical replica),
    // for every public photo, a thumbnail and an avatar too (owner, 2026-12-04).
    it('gives every public photo its own cut 40 px wide as its placeholder', () => {
        expect(query(imageKitGalleryImage('vendors/v/photos/s.png', 100, 'store'))).toBe(
            'ar-16-9,fo-auto,q-80,f-jpg:w-256,c-at_max'
        );
        expect(query(imageKitGalleryImageLqip('vendors/v/photos/s.png', 100, 'store'))).toBe(
            'ar-16-9,fo-auto,q-80,f-jpg:w-40'
        );
        expect(query(imageKitListImagelqip('vendors/v/products/a.png'))).toBe(
            'ar-1-1,cm-pad_resize,bg-FFFFFF,q-85,f-jpg:w-40'
        );
        expect(query(imageKitAvatarLqip('users/u/p.png', 40))).toBe('ar-1-1,fo-face,q-80,f-jpg:w-40');
        expect(query(imageKitStoreAvatarLqip('vendors/v/photos/s.png', 40))).toBe('ar-1-1,fo-auto,q-80,f-jpg:w-40');
        expect(query(imageKitLogoLqip('vendors/v/photos/l.png', 40))).toBe(
            'ar-1-1,cm-pad_resize,bg-FFFFFF,q-80,f-jpg:w-40'
        );
        // A public URL (not in ImageKit) has none.
        expect(imageKitAvatarLqip('https://example.com/a.jpg', 40)).toBeUndefined();
    });

    // Owner, 2026-12-02: a store's photo widens to 2:1 from a medium window up; a vehicle stays 16:9, and a product 3:2
    // (owner, 2026-12-04).
    it('gives each kind its shape for the window, a store 2:1 from medium up', () => {
        expect(galleryAspectRatio('store', SIZE_CLASS.COMPACT)).toBe(16 / 9);
        expect(galleryAspectRatio('store', SIZE_CLASS.MEDIUM)).toBe(2);
        expect(galleryAspectRatio('store', SIZE_CLASS.EXTRA_LARGE)).toBe(2);
        expect(galleryAspectRatio('product', SIZE_CLASS.LARGE)).toBe(3 / 2);
        expect(galleryAspectRatio('vehicle', SIZE_CLASS.EXPANDED)).toBe(16 / 9);
        expect(query(imageKitGalleryImage('vendors/v/photos/s.png', 100, 'store', 2))).toBe(
            'ar-2-1,fo-auto,q-80,f-jpg:w-256,c-at_max'
        );
    });

    // A card's cover is fetched in its own frame's shape, so the cover does not cut the photo again.
    it("cuts a store's card cover to the cover's shape, Card.Cover's 16:9 by default", () => {
        expect(query(imageKitCard('vendors/v/photos/s.png', 100))).toBe('ar-16-9,fo-auto,q-80,f-jpg:w-256,c-at_max');
        expect(query(imageKitCard('vendors/v/photos/s.png', 100, 2))).toBe('ar-2-1,fo-auto,q-80,f-jpg:w-256,c-at_max');
        expect(query(imageKitCardLqip('vendors/v/photos/s.png', 100, 2))).toBe('ar-2-1,fo-auto,q-80,f-jpg:w-40');
    });

    it('refuses a shape ImageKit is not given, rather than cut the photo to another', () => {
        expect(() => imageKitGalleryImage('vendors/v/photos/s.png', 100, 'store', 3)).toThrow(/aspect ratio for 3/);
    });

    it('frames a person around the face, a store photo around its subject and a logo whole', () => {
        expect(query(imageKitAvatar('users/u/p.png', 100))).toBe('ar-1-1,fo-face,q-80,f-jpg:w-256,c-at_max');
        expect(query(imageKitStoreAvatar('vendors/v/photos/s.png', 100))).toBe(
            'ar-1-1,fo-auto,q-80,f-jpg:w-256,c-at_max'
        );
        expect(query(imageKitLogo('vendors/v/photos/l.png', 100))).toBe(
            'ar-1-1,cm-pad_resize,bg-FFFFFF,q-80,f-jpg:w-256,c-at_max'
        );
    });

    // Owner, 2026-12-15: a landing's photo is composed to be cut around its centre, ImageKit's default, so its URL names
    // no focus. It is cut to one of the library's shapes, never to a frame's own size, which made another photo of every
    // pixel of a resized window (owner, 2026-12-11).
    it('cuts a landing photo around its centre, to one of the library’s shapes', () => {
        const photo = { path: 'landing/hero-driver.png' };
        expect(query(imageKitLandingSource(photo, 100, 16 / 9).uri)).toBe('ar-16-9,q-80,f-jpg:w-256,c-at_max');
        expect(query(imageKitLandingSource(photo, 100, 1).uri)).toBe('ar-1-1,q-80,f-jpg:w-256,c-at_max');
        expect(() => imageKitLandingSource(photo, 100, { width: 570.9, height: 1318 })).toThrow();
    });

    it('passes a public URL through and builds nothing without a photo or a measured slot', () => {
        expect(imageKitAvatar('https://example.com/a.jpg', 100)).toBe('https://example.com/a.jpg');
        expect(imageKitListImage(undefined, 100)).toBeUndefined();
        expect(imageKitGalleryImage('vendors/v/photos/s.png', 0, 'store')).toBeUndefined();
    });

    it("hands each platform the same photo: the app's URL, its placeholder, and the web Image's srcset source", () => {
        const photo = { path: 'vendors/v/products/a.png', kind: 'food', removeBackground: false };
        const source = imageKitGallerySource(photo, 186, 'product', 1);
        expect(source.uri).toBe(imageKitGalleryImage(photo, 186, 'product', 1));
        expect(source.lqipUri).toBe(imageKitGalleryImageLqip(photo, 186, 'product', 1));
        expect(source.imageKit).toEqual({
            src: 'vendors/v/products/a.png',
            urlEndpoint: expect.stringMatching(/^https:\/\/ik\.imagekit\.io\//),
            transformation: [{ aspectRatio: '1-1', focus: 'auto', quality: 85, format: 'jpg' }],
            sizes: '186px',
            deviceBreakpoints: [384, 828, 1200, 1920],
            imageBreakpoints: [],
        });
        expect(imageKitGallerySource('https://example.com/a.jpg', 186)).toEqual({ uri: 'https://example.com/a.jpg' });
        expect(imageKitGallerySource(undefined, 186)).toBeUndefined();
    });
});

// The reorderable list's gestures need react-native-gesture-handler's root, as an app's root provides it.
const Screen = ({ children }) => (
    <GestureHandlerRootView>
        <Provider>{children}</Provider>
    </GestureHandlerRootView>
);

describe('DraggablePhotoGallery product options', () => {
    beforeAll(() => setI18nConfig());

    it('turns a stored photo’s background removal on, keeping its path and kind', () => {
        const onChange = jest.fn();
        let tree;
        act(() => {
            tree = renderer.create(
                <Screen>
                    <DraggablePhotoGallery photos={['vendors/v/products/a.png']} onChange={onChange} kind="product" />
                </Screen>
            );
        });
        act(() => tree.root.findByType(Switch).props.onValueChange(true));
        expect(onChange).toHaveBeenCalledWith([
            { path: 'vendors/v/products/a.png', kind: 'item', removeBackground: true },
        ]);
    });

    it('shows no product options in a store gallery', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Screen>
                    <DraggablePhotoGallery photos={['vendors/v/photos/s.png']} onChange={jest.fn()} kind="store" />
                </Screen>
            );
        });
        expect(tree.root.findAllByType(Switch)).toHaveLength(0);
    });
});
