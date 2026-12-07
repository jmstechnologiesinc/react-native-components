jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Badge, IconButton, Provider } from 'react-native-paper';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import QuantityButton from '../../QuantityButton/QuantityButton';
import CartListItem from '../CartListItem';

// A cart line's quantity is changed in the line (owner, 2026-12-07): the product view's selector under the row, its
// least one; the review, which passes no `onQuantityChange`, keeps the line's quantity badge.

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

const storeCart = (cartQuantity, availability = {}) => ({
    vendor: { id: 'store-a', title: 'Store A', photos: [] },
    cartIndustryId: 'Restaurant',
    data: [
        {
            id: 'burger',
            cartId: 'burger-line',
            title: 'Burger',
            cartQuantity,
            price: { amount: 700, currency: USD, scale: 2 },
            availability,
        },
    ],
});

const renderLine = (item, onQuantityChange) =>
    render(
        <CartListItem
            addTitle="Add item"
            item={item}
            onAdd={jest.fn()}
            onDelete={jest.fn()}
            onEdit={jest.fn()}
            onQuantityChange={onQuantityChange}
        />
    );

const pressIcon = (tree, icon) =>
    act(() => {
        tree.root.findAll((node) => node.type === IconButton && node.props.icon === icon)[0].props.onPress();
    });

describe('CartListItem quantity in the line', () => {
    it('changes the quantity with the selector and draws no badge', () => {
        const onQuantityChange = jest.fn();
        const tree = renderLine(storeCart(2, { maxQuantity: 5 }), onQuantityChange);

        expect(tree.root.findAllByType(QuantityButton)).toHaveLength(1);
        expect(tree.root.findAllByType(Badge)).toHaveLength(0);

        pressIcon(tree, MATERIAL_ICONS.increment);
        expect(onQuantityChange).toHaveBeenLastCalledWith('store-a', 'burger-line', 'Restaurant', 3);

        pressIcon(tree, MATERIAL_ICONS.decrease);
        expect(onQuantityChange).toHaveBeenLastCalledWith('store-a', 'burger-line', 'Restaurant', 1);
    });

    it('never goes under one: the line leaves the cart by its removal', () => {
        const tree = renderLine(storeCart(1), jest.fn());
        const [selector] = tree.root.findAllByType(QuantityButton);

        expect(selector.props.minQuantity).toBe(1);
    });

    it('keeps the badge and no selector without onQuantityChange (the review)', () => {
        const tree = renderLine(storeCart(2));

        expect(tree.root.findAllByType(QuantityButton)).toHaveLength(0);
        expect(tree.root.findAllByType(Badge).length).toBeGreaterThan(0);
    });
});
