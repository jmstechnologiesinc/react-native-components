jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { FlatList } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Badge, Provider, Text } from 'react-native-paper';
import { CART_ITEM_TYPE } from '@jmstechnologiesinc/cart';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import ButtonWrapper from '../../ButtonWrapper/ButtonWrapper';
import ProductListItem from '../../ProductList/ProductListItem';
import QuantityButton from '../../QuantityButton/QuantityButton';
import SwipeToDelete from '../../SwipeToDelete/SwipeToDelete';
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
        expect(tree.root.findAllByType(QuantityButton)).toHaveLength(0);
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
