jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Chip, Provider, Text } from 'react-native-paper';

import { localized, setI18nConfig } from '../../Localization/Localization';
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
        // The frame takes its width before the first paint (PhotoGalleryFrame), here its parents' (the window's).
        // Jest's window is 750 wide, a medium one: a store's frame there is 2:1 (owner, 2026-12-02).
        expect(tree.root.findByType(PhotoGalleryMainImage).props.uri).toMatch(/\/vendors\/a\.jpg\?tr=ar-2-1,/);
    });

    // The M3 Design Kit's «Examples/Reviews» hero (owner, 2026-12-04): under the photo, the name and the address; over
    // it the store's chips, its hours then its call; the name's place reported from the top.
    it("writes the name under the photo, the store's chips over it, and reports where the name is", () => {
        const onLayoutTitleOffsetY = jest.fn();
        const onPressCall = jest.fn();
        const tree = render(
            <VendorView
                title="Store"
                photos={['vendors/a.jpg']}
                formattedAddress="1 City Hall Square"
                formattedHours="Open until 10:00 PM"
                onPressCall={onPressCall}
                onLayoutTitleOffsetY={onLayoutTitleOffsetY}
            />
        );
        // The hours are the header's supporting text under the address (owner D4, 2026-12-11), not a chip.
        const texts = tree.root.findAllByType(Text).map((node) => node.props.children);
        expect(texts).toEqual(expect.arrayContaining(['Store', '1 City Hall Square', 'Open until 10:00 PM']));
        const [call, ...rest] = tree.root.findAllByType(Chip);
        expect(rest).toHaveLength(0);
        expect(call.props).toMatchObject({ mode: 'outlined', icon: 'phone', children: localized('global.call') });
        // Not highlighted: MD3's flat chip, outlined, with no elevation.
        expect(call.props.elevated).toBeUndefined();
        act(() => call.props.onPress());
        expect(onPressCall).toHaveBeenCalledTimes(1);

        // The photo's band measures its width; the words, after it, report their place.
        const laidOut = tree.root.findAll((node) => typeof node.type === 'string' && node.props.onLayout);
        act(() => laidOut.at(-1).props.onLayout({ nativeEvent: { layout: { x: 0, y: 240, width: 400, height: 90 } } }));
        expect(onLayoutTitleOffsetY).toHaveBeenLastCalledWith(240);
    });

    // Plan 2026-12-08, item 36: when an order placed now arrives, between the hours and the call; none untold.
    it('shows when an order arrives, before its call, only when told', () => {
        const props = { title: 'Store', photos: ['vendors/a.jpg'], formattedHours: 'Open until 10:00 PM' };
        const told = render(
            <VendorView {...props} formattedArrival="Arrives around 7:35 PM" onPressCall={jest.fn()} />
        );
        const [arrival, call] = told.root.findAllByType(Chip);
        expect(arrival.props).toMatchObject({
            mode: 'outlined',
            icon: 'timer-outline',
            accessibilityRole: 'text',
            children: 'Arrives around 7:35 PM',
        });
        expect(arrival.props.onPress).toBeUndefined();
        expect(call.props.icon).toBe('phone');

        const untold = render(<VendorView {...props} />);
        expect(untold.root.findAll((node) => node.props.testID === 'vendor-view-arrival')).toHaveLength(0);
    });

    // The way's time and fee: the header's subtitle under the address, not a chip (owner, 2026-12-09).
    it('writes how long and at what fee under the address, only when told', () => {
        const tree = render(
            <VendorView
                title="Store"
                photos={['vendors/a.jpg']}
                formattedAddress="1 City Hall Square"
                formattedFulfillmentDetails="25 minutes · Delivery $3.99"
            />
        );
        const texts = tree.root.findAllByType(Text).map((node) => node.props.children);
        expect(texts.indexOf('25 minutes · Delivery $3.99')).toBe(texts.indexOf('1 City Hall Square') + 1);
        expect(tree.root.findAllByType(Chip)).toHaveLength(0);

        const untold = render(<VendorView title="Store" photos={['vendors/a.jpg']} formattedFulfillmentDetails="" />);
        const details = untold.root.findAll((node) => node.props.testID === 'vendor-view-fulfillment-details');
        expect(details).toHaveLength(0);
    });

    // Report 2026-12-10, piece 3 B3: each notice its own card with its own actions, never one joined sentence.
    it('draws each notice on its own card, with its actions', () => {
        const onPress = jest.fn();
        const tree = render(
            <VendorView
                title="Store"
                notices={[
                    {
                        key: 'orderability',
                        message: 'Too far.',
                        actions: [{ label: 'Change address', onPress, testID: 'change-address' }],
                    },
                    { key: 'minimumAge', message: 'You must be 21.' },
                ]}
            />
        );
        const notice = (key) => tree.root.find((node) => node.props.testID === `vendor-view-notice-${key}`);
        expect(notice('orderability').props.message).toBe('Too far.');
        expect(notice('minimumAge').props.message).toBe('You must be 21.');

        act(() => tree.root.find((node) => node.props.testID === 'change-address' && node.props.onPress).props.onPress());
        expect(onPress).toHaveBeenCalled();

        const quiet = render(<VendorView title="Store" />);
        expect(quiet.root.findAll((node) => String(node.props.testID).startsWith('vendor-view-notice'))).toHaveLength(0);
    });

    // Owner, 2026-12-09: while the host reads them the line keeps one line's height, empty and hidden from assistive
    // technology, so nothing under the header moves.
    it('keeps the line’s place while its details are read', () => {
        const byTestID = (tree, testID) => tree.root.findAll((node) => node.props.testID === testID);
        const pending = render(<VendorView title="Store" photos={['vendors/a.jpg']} fulfillmentDetailsLoading />);
        const [place] = byTestID(pending, 'vendor-view-fulfillment-details-pending');
        expect(place.props).toMatchObject({
            style: { height: appTheme.fonts.bodySmall.lineHeight },
            'aria-hidden': true,
            importantForAccessibility: 'no-hide-descendants',
        });

        const answered = render(
            <VendorView
                title="Store"
                photos={['vendors/a.jpg']}
                formattedFulfillmentDetails="25 minutes"
                fulfillmentDetailsLoading
            />
        );
        expect(byTestID(answered, 'vendor-view-fulfillment-details-pending')).toHaveLength(0);
        expect(answered.root.findAllByType(Text).map((node) => node.props.children)).toContain('25 minutes');
    });

    it('draws no photo for a store without one', () => {
        const tree = render(<VendorView title="Store" photos={[]} />);
        expect(tree.root.findAll((node) => node.props.testID === 'photo-gallery-band')).toHaveLength(0);
        expect(tree.root.findAllByType(PhotoGalleryMainImage)).toHaveLength(0);
    });
});
