jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider, Text } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import QuantityButton from '../../QuantityButton/QuantityButton';
import CartLineQuantityControl from '../CartLineQuantityControl.web';

// The web's cart line quantity (owner, 2026-12-08: Uber's collapsed count, web only): its count until pointed at or
// pressed, then the product view's selector; folded only when a mouse leaves it, never on a timer.

beforeAll(() => setI18nConfig());

const mounted = [];

afterEach(() => {
    act(() => mounted.splice(0).forEach((tree) => tree.unmount()));
});

const render = (props = {}) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <CartLineQuantityControl value={2} minQuantity={1} onPress={jest.fn()} {...props} />
            </Provider>
        );
    });
    mounted.push(tree);
    return tree;
};

// The control itself (its Pressable), not the host views it draws.
const controlOf = (tree) =>
    tree.root.find(
        (node) =>
            node.props.testID === 'cart-line-quantity' &&
            typeof node.props.onPointerEnter === 'function' &&
            typeof node.type !== 'string'
    );

const mouse = { nativeEvent: { pointerType: 'mouse' } };
const touch = { nativeEvent: { pointerType: 'touch' } };

const isOpen = (tree) => tree.root.findAllByType(QuantityButton).length > 0;

describe('CartLineQuantityControl (web)', () => {
    it('shows only its count until pressed, then the selector, which stays open', () => {
        const tree = render();

        expect(isOpen(tree)).toBe(false);
        expect(tree.root.findByType(Text).props.children).toBe(2);

        act(() => controlOf(tree).props.onPress());
        expect(isOpen(tree)).toBe(true);
    });

    it('opens while a mouse is on it, stays open over its own − and +, and folds when the mouse leaves', () => {
        const tree = render();

        act(() => controlOf(tree).props.onPointerEnter(mouse));
        expect(isOpen(tree)).toBe(true);
        // Its selector's buttons are under the pointer once it opens; their hover is theirs, not a leave.
        expect(controlOf(tree).props.onHoverOut).toBeUndefined();

        act(() => controlOf(tree).props.onPointerLeave(mouse));
        expect(isOpen(tree)).toBe(false);
    });

    it('opens under a finger only when pressed, a touch’s enter and leave being its press', () => {
        const tree = render();

        act(() => controlOf(tree).props.onPointerEnter(touch));
        expect(isOpen(tree)).toBe(false);

        act(() => controlOf(tree).props.onPress());
        act(() => controlOf(tree).props.onPointerLeave(touch));
        expect(isOpen(tree)).toBe(true);
    });

    it('changes through its accessibility actions without opening, within its least and most', () => {
        const onPress = jest.fn();
        const tree = render({ value: 1, maxQuantity: 2, onPress });
        const control = controlOf(tree);

        expect(control.props.accessibilityRole).toBe('adjustable');
        expect(control.props.accessibilityLabel).toBe('Quantity');
        expect(control.props.accessibilityValue).toEqual({ now: 1, min: 1, max: 2 });

        act(() => control.props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } }));
        expect(onPress).not.toHaveBeenCalled();

        act(() => control.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }));
        expect(onPress).toHaveBeenCalledWith(2);
        expect(isOpen(tree)).toBe(false);
    });

    it('does not open while the line cannot change', () => {
        const tree = render({ isDisabled: true });

        act(() => controlOf(tree).props.onPointerEnter(mouse));
        expect(isOpen(tree)).toBe(false);
    });
});
