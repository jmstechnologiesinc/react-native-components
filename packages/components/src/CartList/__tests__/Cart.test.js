jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { FlatList, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Badge, Provider, Text } from 'react-native-paper';
import { CART_ITEM_TYPE } from '@jmstechnologiesinc/cart';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import ButtonWrapper from '../../ButtonWrapper/ButtonWrapper';
import ListDivider from '../../ListRow/ListDivider';
import ProductListItem from '../../ProductList/ProductListItem';
import SwipeToDelete from '../../SwipeToDelete/SwipeToDelete';
import CartLineQuantity from '../CartLineQuantity';
import Cart from '..';

// The cart is composed from its pieces (Cart.List → Cart.Store → Cart.Line, Cart.AddItem); each line is the M3 kit's
// list item with one trailing text (owner, 2026-12-07).

jest.useFakeTimers();

const mounted = [];

const render = (element) => {
    let tree;
    act(() => {
        // Each line sits in its swipe to remove (SwipeToDelete), a gesture under the app's gesture root.
        tree = renderer.create(
            <GestureHandlerRootView>
                <Provider theme={appTheme}>{element}</Provider>
            </GestureHandlerRootView>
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

const USD = { code: 'USD', base: 10, exponent: 2 };
const money = (amount) => ({ amount, currency: USD, scale: 2 });

const VENDOR = { id: 'store-a', title: 'Store A', photos: [] };
const burger = {
    id: 'burger',
    cartId: 'burger-line',
    title: 'Burger',
    cartQuantity: 2,
    price: money(700),
    availability: {},
};
const fries = {
    id: 'fries',
    cartId: 'fries-line',
    title: 'Fries',
    cartQuantity: 1,
    price: money(300),
    availability: {},
};

const SECTIONS = [
    { key: 'Restaurant-industryTitle', type: CART_ITEM_TYPE.industryTitle, data: [{}] },
    { key: 'store-a-Restaurant', type: CART_ITEM_TYPE.industryTitle, data: [{}] },
    { vendor: VENDOR, cartIndustryId: 'Restaurant', data: [burger, fries] },
];

const texts = (tree) =>
    tree.root
        .findAllByType(Text)
        .map((node) => [].concat(node.props.children).join(''))
        .filter(Boolean);

// «Add item» (ButtonWrapper under a store).
const addItemButtons = (tree) => tree.root.findAllByType(ButtonWrapper);

const renderCart = (props = {}) =>
    render(
        <Cart.List
            sections={SECTIONS}
            addTitle="Add item"
            onAdd={jest.fn()}
            onDelete={jest.fn()}
            onEdit={jest.fn()}
            {...props}
        />
    );

describe('Cart', () => {
    it('draws each line with its total trailing and its units at their price, and no badge or selector', () => {
        const tree = renderCart();

        expect(texts(tree)).toEqual(expect.arrayContaining(['Burger', '$14.00', '2 × $7.00', 'Fries', '$3.00']));
        expect(tree.root.findAllByType(Badge)).toHaveLength(0);
        expect(tree.root.findAllByType(CartLineQuantity)).toHaveLength(0);
    });

    it('with a quantity handler, trails each line with its selector and puts its price in its supporting text', () => {
        const onQuantityChange = jest.fn();
        const tree = renderCart({ onQuantityChange });
        const selectors = tree.root.findAllByType(CartLineQuantity);

        expect(selectors).toHaveLength(2);
        expect(selectors[0].props).toEqual(expect.objectContaining({ value: 2, minQuantity: 1 }));
        expect(texts(tree)).toEqual(expect.arrayContaining(['Burger', '$14.00', 'Fries', '$3.00']));
        expect(texts(tree)).not.toContain('2 × $7.00');
        expect(tree.root.findAllByType(ProductListItem)[0].props.formattedPrice).toBeUndefined();

        act(() => selectors[0].props.onPress(3));
        expect(onQuantityChange).toHaveBeenCalledWith('store-a', 'burger-line', 'Restaurant', 3);
    });

    it('trails each line with its selector alone, no remove button, the line leaving by its swipe', () => {
        const onDelete = jest.fn();
        const tree = renderCart({ onQuantityChange: jest.fn(), onDelete });
        const trailing = tree.root.findAllByType(CartLineQuantity)[0].parent;

        expect(trailing.children.map((child) => child.type)).toEqual([CartLineQuantity]);
        expect(tree.root.findAllByProps({ testID: 'cart-line-remove' })).toHaveLength(0);

        act(() => tree.root.findAllByType(SwipeToDelete)[0].props.onSwipeableRightOpen());
        expect(onDelete).toHaveBeenCalledWith('store-a', 'burger-line', 'Restaurant');
    });

    it('with its quantity disabled (the review), shows each selector disabled and keeps the line pressable', () => {
        const onEdit = jest.fn();
        const tree = renderCart({ onQuantityChange: jest.fn(), onEdit, isQuantityDisabled: true });

        expect(tree.root.findAllByType(CartLineQuantity).map((selector) => selector.props.isDisabled)).toEqual([
            true,
            true,
        ]);
        expect(tree.root.findAllByType(ProductListItem)[0].props.disabled).toBe(false);

        act(() => tree.root.findAllByType(ProductListItem)[0].props.onPress());
        expect(onEdit).toHaveBeenCalledWith(burger, VENDOR, 'Restaurant');
    });

    it('heads each store with its row unless the host shows the store in its summary', () => {
        expect(texts(renderCart())).toContain('Store A');

        const hidden = renderCart({ isStoreHeaderHidden: true });
        expect(texts(hidden)).not.toContain('Store A');
        expect(texts(hidden)).toEqual(expect.arrayContaining(['Burger', 'Fries']));
    });

    it('draws no divider between lines', () => {
        const tree = renderCart();

        expect(tree.root.findAllByType(ListDivider)).toHaveLength(0);
    });

    it("draws the selector in the style Paper hands the row's trailing element", () => {
        const tree = renderCart({ onQuantityChange: jest.fn() });
        const trailing = tree.root.findAllByType(CartLineQuantity)[0].parent;

        expect(StyleSheet.flatten(trailing.props.style)).toEqual(expect.objectContaining({ marginLeft: 16 }));
    });

    it('keys every entry apart, so the list draws no duplicate keys', () => {
        const tree = renderCart();
        const { keyExtractor } = tree.root.findByType(FlatList).props;

        const keys = SECTIONS.map((entry) => keyExtractor(entry));
        expect(new Set(keys).size).toBe(SECTIONS.length);
    });

    it("hands the store's handlers the line, its store and its industry", () => {
        const onEdit = jest.fn();
        const onDelete = jest.fn();
        const onAdd = jest.fn();
        const tree = renderCart({ onEdit, onDelete, onAdd });

        act(() => tree.root.findAllByType(ProductListItem)[0].props.onPress());
        expect(onEdit).toHaveBeenCalledWith(burger, VENDOR, 'Restaurant');

        act(() => tree.root.findAllByType(SwipeToDelete)[1].props.onSwipeableRightOpen());
        expect(onDelete).toHaveBeenCalledWith('store-a', 'fries-line', 'Restaurant');

        act(() => addItemButtons(tree)[0].props.onPress());
        expect(onAdd).toHaveBeenCalledWith(VENDOR, 'Restaurant');
    });

    it("keeps one line's swipe from blocking another line's press", () => {
        const onEdit = jest.fn();
        const tree = renderCart({ onEdit });
        const [burgerSwipe] = tree.root.findAllByType(SwipeToDelete);

        act(() => burgerSwipe.props.handleSwipeChange(false));
        act(() => tree.root.findAllByType(ProductListItem)[0].props.onPress());
        act(() => tree.root.findAllByType(ProductListItem)[1].props.onPress());

        expect(onEdit).toHaveBeenCalledTimes(1);
        expect(onEdit).toHaveBeenCalledWith(fries, VENDOR, 'Restaurant');
    });

    it('lets a host compose its own store from the pieces', () => {
        const tree = renderCart({
            renderStore: (store) => (
                <Cart.Store store={store}>
                    {store.data.map((line) => (
                        <Cart.Line key={line.cartId} line={line} />
                    ))}
                </Cart.Store>
            ),
        });

        expect(tree.root.findAllByType(ProductListItem)).toHaveLength(2);
        expect(addItemButtons(tree)).toHaveLength(0);
    });

    it("draws the host's footer under each store (the review's tips)", () => {
        const tree = renderCart({ renderStoreFooter: (store) => <Text>{`tips ${store.vendor.id}`}</Text> });

        expect(texts(tree)).toContain('tips store-a');
    });
});
