jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Card, Icon, Provider, Text, TouchableRipple } from 'react-native-paper';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

import { LayoutContext, NO_LAYOUT } from '../../Layout/LayoutContext';
import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import CardCoverImage from '../../CardCoverImage/CardCoverImage';
import ProductListCard from '../ProductListCard';
import ProductListGrid, { GRID_VARIANT } from '../ProductListGrid';
import ProductListHorizontalCard from '../ProductListHorizontalCard';
import MediaCard from '../../MediaCard/MediaCard';

// The adaptive product grid (Google's Shopping sample, Figma 293:38364): the existing sticky sections, each a feed of
// the sample's product cards in the system's columns.

jest.useFakeTimers();

const mounted = [];

const render = (element, width) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <LayoutContext.Provider value={{ ...NO_LAYOUT, width, inPane: true }}>{element}</LayoutContext.Provider>
            </Provider>
        );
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

const product = (id, title, photo = 'menu/ajiaco.jpg') => ({
    id,
    title,
    photo,
    price: { formattedValue: '$24.15' },
    availability: { isOutofStock: false },
});

const SECTIONS = [
    {
        id: 'platos',
        title: 'Platos',
        data: [product('a', 'Bandeja Paisa'), product('b', 'Ajiaco'), product('c', 'Sancocho', null)],
    },
];

const cardsOf = (tree) => tree.root.findAll((node) => node.type === ProductListCard);

describe('ProductList.Grid', () => {
    it('lays a 412 dp pane out in two columns inside the pane inset, as the sample does on a phone', () => {
        const tree = render(<ProductListGrid sections={SECTIONS} onPress={jest.fn()} />, 412);

        // 412 less the pane's 16 on each side, two columns 8 apart: 186 each.
        expect(cardsOf(tree).map((card) => card.props.photoWidth)).toEqual([186, 186, 186]);
    });

    it('follows its pane: three columns in the sample medium window list (605 dp)', () => {
        const tree = render(<ProductListGrid sections={SECTIONS} onPress={jest.fn()} />, 605);

        expect(cardsOf(tree)[0].props.photoWidth).toBe(185);
    });

    it("lays a large window's 748 dp list out in the sample's three columns of size L cards", () => {
        const initial = Dimensions.get('window');
        act(() => Dimensions.set({ window: { ...initial, width: 1440 } }));
        try {
            // A pane whose list is the sample's 748 (its 16 insets on both sides): three 244 dp columns 8 apart.
            const tree = render(<ProductListGrid sections={SECTIONS} onPress={jest.fn()} />, 748 + 32);
            expect(cardsOf(tree).map((card) => [card.props.photoWidth, card.props.size])).toEqual([
                [244, 'L'],
                [244, 'L'],
                [244, 'L'],
            ]);
        } finally {
            act(() => Dimensions.set({ window: initial }));
        }
    });

    it('fetches a padded card photo at the card width less its padding, and fills the selected card', () => {
        const tree = render(
            <ProductListGrid sections={SECTIONS} padded isSelected={(item) => item.id === 'b'} onPress={jest.fn()} />,
            412
        );

        const [first, second] = cardsOf(tree);
        expect(first.props.photoWidth).toBe(186 - 2 * appTheme.spacing.x3);
        expect(second.props.selected).toBe(true);
        const selectedCard = second.findByType(Card);
        expect(StyleSheet.flatten(selectedCard.props.style).backgroundColor).toBe(appTheme.colors.surfaceContainerHigh);
        expect(StyleSheet.flatten(first.findByType(Card).props.style).backgroundColor).toBe('transparent');
    });

    it("badges a product's photo with its units in the cart, and only the products in the cart", () => {
        const tree = render(
            <ProductListGrid sections={SECTIONS} productItemQuantityMapping={{ b: 2 }} onPress={jest.fn()} />,
            412
        );

        expect(cardsOf(tree).map((card) => card.props.cartQuantity)).toEqual([undefined, 2, undefined]);
        const badges = tree.root.findAll((node) => node.props.testID === 'product-card-b-cart-quantity');
        expect(badges[0].props.children).toBe(2);
        expect(tree.root.findAll((node) => node.props.testID === 'product-card-a-cart-quantity')).toHaveLength(0);
    });

    it("lays a menu out as horizontal cards, one 380 dp column on a phone, each with its units in the cart at its bottom line's end", () => {
        const tree = render(
            <ProductListGrid
                sections={SECTIONS}
                variant={GRID_VARIANT.horizontal}
                productItemQuantityMapping={{ b: 2, c: 1 }}
                onPress={jest.fn()}
            />,
            412
        );

        const cards = tree.root.findAll((node) => node.type === ProductListHorizontalCard);
        expect(cards.map((card) => card.props.cartQuantity)).toEqual([undefined, 2, 1]);
        expect(cardsOf(tree)).toHaveLength(0);
        // 412 less the pane's 16 on each side: one 328 dp minimum column takes the whole 380.
        const cells = tree.root.findAll((node) => /^feed-item-\d+$/.test(node.props.testID ?? ''));
        expect(StyleSheet.flatten(cells[0].props.style).width).toBe(380);
        // The cart icon and the units, as the video card's views, with or without a photo; nothing for an item not in
        // the cart.
        const trailingOf = (id) =>
            tree.root.findAll((node) => node.props.testID === `product-card-${id}-trailing` && node.type === View);
        expect(trailingOf('b')[0].findByType(Icon).props.source).toBe(MATERIAL_ICONS.cart);
        expect(trailingOf('b')[0].findByType(Text).props.children).toBe(2);
        expect(trailingOf('b')[0].findByType(Text).props.variant).toBe('labelMedium');
        expect(cards[2].findByType(MediaCard).props.withMedia).toBe(false);
        expect(trailingOf('c')[0].findByType(Text).props.children).toBe(1);
        expect(trailingOf('a')).toHaveLength(0);
    });

    it("reports a pressed product, pressed through Paper's TouchableRipple (MD3's state layer)", () => {
        const onPress = jest.fn();
        const tree = render(<ProductListGrid sections={SECTIONS} onPress={onPress} />, 412);

        expect(cardsOf(tree)[1].findByType(Card).props.onPress).toBeUndefined();
        act(() => cardsOf(tree)[1].findByType(TouchableRipple).props.onPress());

        expect(onPress).toHaveBeenCalledWith(SECTIONS[0].data[1]);
    });

    it("dims a disabled card's content to MD3's 0.38 and does not press it", () => {
        const tree = render(<ProductListCard title="Soup" disabled onPress={jest.fn()} />, 412);
        const ripple = tree.root.findByType(TouchableRipple);

        expect(ripple.props.disabled).toBe(true);
        expect(StyleSheet.flatten(ripple.props.children.props.style).opacity).toBe(0.38);
    });
});

describe('ProductList.Card', () => {
    it('cuts the photo square at the width it is drawn, and draws no photo for a product without one', () => {
        const tree = render(<ProductListCard title="Ajiaco" photo="menu/ajiaco.jpg" photoWidth={186} />, 412);
        const [cover] = tree.root.findAll((node) => node.type === CardCoverImage);
        expect(cover.props.source.uri).toContain('ar-1-1');

        const empty = render(<ProductListCard title="Sancocho" photoWidth={186} />, 412);
        expect(empty.root.findByType(CardCoverImage).props.source).toBeUndefined();
    });
});

describe('ProductList.HorizontalCard', () => {
    it('drops the photo slot for an item without a photo and lists the price and availability', () => {
        const tree = render(
            <ProductListHorizontalCard title="Ajiaco" formattedPrice="$24.15" isOutofStock description="Soup" />,
            412
        );
        const media = tree.root.findByType(MediaCard);

        expect(media.props.withMedia).toBe(false);
        expect(media.props.metadata).toEqual(['$24.15', 'Out of stock']);
        expect(tree.root.findAll((node) => node.type === CardCoverImage)).toHaveLength(0);
    });

    // Messaging program A2: a menu the server says is closed is one word in the card's data, beside the price.
    it('says «Closed» beside the price for a closed menu', () => {
        const tree = render(<ProductListHorizontalCard title="Ajiaco" formattedPrice="$24.15" isMenuClosed />, 412);
        expect(tree.root.findByType(MediaCard).props.metadata).toEqual(['$24.15', 'Closed']);
    });

    it('cuts a horizontal photo 3:2 and keeps it at the top, its own height, when the text is taller', () => {
        const tree = render(<ProductListHorizontalCard title="Ajiaco" photo="menu/ajiaco.jpg" />, 412);
        const cover = tree.root.findByType(CardCoverImage);

        expect(cover.props.source.uri).toContain('ar-3-2');
        expect(StyleSheet.flatten(cover.props.style).alignSelf).toBe('flex-start');
    });
});
