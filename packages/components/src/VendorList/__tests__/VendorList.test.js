jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Dimensions, FlatList } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Card, Provider } from 'react-native-paper';

import CardCoverImage from '../../CardCoverImage/CardCoverImage';
import { LayoutContext, NO_LAYOUT } from '../../Layout/LayoutContext';
import { paneMetrics, SIZE_CLASS } from '../../Layout/metrics';
import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import VendorList from '../VendorList';

// The vendors as MD3's feed: one column of cards on a phone, more where they fit, each card as wide as its column
// and its photo fetched at that width.

const INITIAL_WINDOW = Dimensions.get('window');
// Widths are taken from the theme's tokens: the feed's gap (MD3 cards: 8 at most) and column minimum (Layout
// `useFeedColumns`), and the system's side inset, the window's MD3 margin (`useSideInset`).
const GAP = appTheme.spacing.x2;
const FEED_COLUMN_MIN_WIDTH = paneMetrics(appTheme).feedColumnMinWidth;
const PHONE_MARGIN = paneMetrics(appTheme, SIZE_CLASS.COMPACT).margin;
const LARGE_MARGIN = paneMetrics(appTheme, SIZE_CLASS.LARGE).margin;
// A card's photo is fetched at its column's width, whole dp (Layout `feedColumns`).
const PHONE_CARD = Math.floor(390 - 2 * PHONE_MARGIN);

const vendor = (id, ...photos) => ({
    id,
    title: `Vendor ${id}`,
    photos,
    industries: [],
    formattedFulfillmentMethod: 'Delivery',
    formattedHitDistance: '0.9 mi',
});
const SECTIONS = [
    { data: [vendor('a', 'vendors/a.jpg', 'vendors/a-2.jpg'), vendor('b', 'https://example.com/b.jpg')] },
];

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
    });
    act(() => {
        Dimensions.set({ window: INITIAL_WINDOW });
    });
});

beforeAll(() => setI18nConfig());

const listOf = (tree) => tree.root.findByType(FlatList);
const cardsOf = (tree) => tree.root.findAllByType(Card);
const flatStyle = (style) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const list = () => <VendorList sections={SECTIONS} withPaddingHorizontal onPress={() => {}} />;
/** The list in the width its parents give it (its pane's, the room beside a rail). */
const givenWidth = (width, element = list()) => (
    <Provider theme={appTheme}>
        <LayoutContext.Provider value={{ ...NO_LAYOUT, width }}>{element}</LayoutContext.Provider>
    </Provider>
);
const renderIn = (width, element) => {
    let tree;
    act(() => {
        tree = renderer.create(givenWidth(width, element));
    });
    mounted.push(tree);
    return tree;
};

const setWindowWidth = (width) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width } });
    });

describe('VendorList', () => {
    // A phone's window unless a test says otherwise.
    beforeEach(() => setWindowWidth(390));

    it("on a phone, is one column of cards as wide as the screen's margins leave", () => {
        const tree = renderIn(390);
        expect(listOf(tree).props.onLayout).toBeUndefined();
        expect(listOf(tree).props.numColumns).toBe(1);
        expect(listOf(tree).props.columnWrapperStyle).toBeUndefined();
        const cardStyle = flatStyle(cardsOf(tree)[0].props.style);
        expect(cardStyle).toEqual(expect.objectContaining({ marginLeft: PHONE_MARGIN, marginRight: PHONE_MARGIN }));
        // It stretches to the list less its margins: no width of its own to lag behind the list's.
        expect(cardStyle.width).toBeUndefined();
    });

    // MD3: one column on a compact window, however wide the list.
    it('stays one column on a compact window, outside any layout taking the window as its width', () => {
        setWindowWidth(599);
        const tree = render(list());
        expect(listOf(tree).props.numColumns).toBe(1);
    });

    // The system's feed grid: columns at least `feedColumnMinWidth` (360) wide, the feed's gap between them.
    it('lays the cards out in as many columns of the feed minimum as fit, each card its share of the row', () => {
        // The window would fit more: the pane's width decides.
        setWindowWidth(1440);
        // 808 less the large window's margins, 760: two columns of 360 and their gap (2 × 360 + 8 = 728), not three.
        expect(FEED_COLUMN_MIN_WIDTH).toBe(360);
        expect(GAP).toBe(8);
        const tree = renderIn(808);
        expect(listOf(tree).props.numColumns).toBe(2);
        expect(flatStyle(listOf(tree).props.columnWrapperStyle)).toEqual({
            paddingLeft: LARGE_MARGIN - GAP / 2,
            paddingRight: LARGE_MARGIN - GAP / 2,
        });
        const cell = cardsOf(tree)[0].parent.parent;
        expect(flatStyle(cell.props.style)).toEqual({ width: '50%', paddingHorizontal: GAP / 2 });
        expect(flatStyle(cardsOf(tree)[0].props.style).width).toBeUndefined();
        // Rows as far apart as columns, the cards with no margin of their own.
        expect(flatStyle(listOf(tree).props.ItemSeparatorComponent.props.style)).toEqual({ height: GAP });
        expect(flatStyle(cardsOf(tree)[0].props.style).marginVertical).toBeUndefined();
    });

    it('is a new list when its number of columns changes, as React Native requires', () => {
        const tree = renderIn(390);
        const singleColumn = listOf(tree);
        expect(singleColumn.props.numColumns).toBe(1);
        // A resized window gives the pane a new width.
        act(() => tree.update(givenWidth(808)));
        expect(listOf(tree)).not.toBe(singleColumn);
        expect(listOf(tree).props.numColumns).toBe(2);
    });

    // A photo fetched at a guessed width and again at the final one was emptied in between: a flash.
    it('fetches each photo at its final width from the first render, and only once', () => {
        const tree = renderIn(390);
        const coverUris = () => tree.root.findAllByType(CardCoverImage).map((cover) => cover.props.source?.uri);
        const shown = coverUris();
        expect(shown[0]).toContain(':w-750,c-at_max');

        // A render at the same width (a parent's state) fetches nothing new.
        act(() => tree.update(givenWidth(390)));
        expect(coverUris()).toEqual(shown);
    });

    it("fetches a vendor's main photo from ImageKit at its card's width, cut to the card's 2:1 cover", () => {
        const tree = renderIn(390);
        const [ownPhoto, publicPhoto] = tree.root.findAllByType(CardCoverImage).map((cover) => cover.props.source);
        // ImageKit's SDK chain (plan §4): its first photo alone, of two, cut around the subject to the cover's own 2:1
        // (owner, 2026-12-02: one cut, not 16:9 cut again by the cover), then the card's width at 2× (358 × 2 = 716),
        // rounded up to the SDK's next breakpoint, 750, and never enlarged.
        expect(PHONE_CARD).toBe(358);
        expect(ownPhoto.uri).toMatch(/\/vendors\/a\.jpg\?tr=ar-2-1,fo-auto,q-80(,f-\w+)?:w-750,c-at_max$/);
        // Its placeholder: the same cut, 40 px wide (m3.material.io's thumbnails').
        expect(ownPhoto.lqipUri).toMatch(/\/vendors\/a\.jpg\?tr=ar-2-1,fo-auto,q-80(,f-\w+)?:w-40$/);
        // A public photo is shown as it is, without a placeholder.
        expect(publicPhoto.uri).toBe('https://example.com/b.jpg');
        expect(publicPhoto.lqipUri).toBeUndefined();
    });

    // ImageKit's lazy-loading guide: no photo in view waits (owner, 2026-12-11).
    it("loads the first screen's photos at once, and the rest lazily", () => {
        act(() => {
            Dimensions.set({ window: { ...INITIAL_WINDOW, width: 390, height: 844 } });
        });
        const stores = [...'abcdefgh'].map((id) => vendor(id, `vendors/${id}.jpg`));
        const tree = renderIn(390, <VendorList sections={[{ data: stores }]} withPaddingHorizontal onPress={() => {}} />);
        const loadings = tree.root.findAllByType(CardCoverImage).map((cover) => cover.props.loading);
        // 358 wide, 179 tall: an 844 tall window holds at most five of them.
        expect(loadings).toEqual([...Array(5).fill('eager'), ...Array(3).fill(undefined)]);
    });

    // Plan 2026-12-08, item 33: what the store offers now, as the host words it, then how far; every line shown.
    it("reads a store's details and distance in its subhead, or how it serves and how far without them", () => {
        const detailed = {
            ...vendor('c'),
            formattedCardDetails: ['Open until 10:00 PM', '25–35 min', 'Delivery $3.99'],
        };
        const tree = render(
            <VendorList sections={[{ data: [detailed, vendor('d')] }]} withPaddingHorizontal onPress={() => {}} />
        );
        const [withDetails, without] = tree.root.findAllByType(Card.Title).map((title) => title.props);

        expect(withDetails.subtitle).toBe('Open until 10:00 PM · 25–35 min · Delivery $3.99 · 0.9 mi');
        expect(withDetails.subtitleNumberOfLines).toBe(0);
        expect(without.subtitle).toBe('Delivery · 0.9 mi');
    });
});
