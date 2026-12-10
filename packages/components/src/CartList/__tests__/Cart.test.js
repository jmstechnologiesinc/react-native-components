// The order's line comes through the library's barrel (Order.ProductList), which reads the device's locales on import.
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
    getLocales: jest.fn(() => [{ languageCode: 'en', languageTag: 'en', countryCode: 'US', isRTL: false }]),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { FlatList, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Button, Provider, Text } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import ButtonWrapper from '../../ButtonWrapper/ButtonWrapper';
import ListDivider from '../../ListRow/ListDivider';
import OrderProductList from '../../Order/OrderProductList';
import ProductListItem from '../../ProductList/ProductListItem';
import SwipeToDelete from '../../SwipeToDelete/SwipeToDelete';
import TipsFilter from '../../TipsFilter/TipsFilter';
import CartLineQuantityControl from '../CartLineQuantityControl';
import Cart from '..';

// The cart is composed by its screen from its pieces under Cart.Provider (Cart.List → Cart.Store → Cart.StoreSection,
// Cart.Lines → Cart.Line with its trailing Cart.LineQuantity; Cart.AddItem, Cart.Tips), each reading its store, its
// line and the cart's actions from the cart's contexts.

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

const SIZE = {
    size: { id: 'size', parentId: null, taxonomyType: 'attributeGroup', title: 'Size' },
    large: {
        id: 'large',
        parentId: 'size',
        taxonomyType: 'attributeOption',
        title: 'Large',
        value: true,
        price: money(250),
    },
};

const VENDOR = { id: 'store-a', title: 'Store A', photos: [] };
const burger = {
    id: 'burger',
    cartId: 'burger-line',
    title: 'Burger',
    cartQuantity: 2,
    price: money(700),
    availability: {},
    attributeGroup: SIZE,
};
const fries = {
    id: 'fries',
    cartId: 'fries-line',
    title: 'Fries',
    cartQuantity: 1,
    price: money(300),
    availability: {},
};
const STORE = { vendor: VENDOR, cartIndustryId: 'Restaurant', data: [burger, fries] };
const TIPS = {
    description: 'Tips go to your courier',
    selectedTipsPercentIndex: 1,
    options: [
        { value: 0, formattedValue: '0' },
        { value: 10, formattedValue: '10%' },
    ],
};

const texts = (tree) =>
    tree.root
        .findAllByType(Text)
        .map((node) => [].concat(node.props.children).join(''))
        .filter(Boolean);

// The row's trailing slot: the view Paper's `right` style is drawn on, around the line's quantity.
const trailingSlotOf = (tree) => {
    let node = tree.root.findAllByType(CartLineQuantityControl)[0].parent;
    while (node && !node.props.style) node = node.parent;
    return node;
};

const actionsOf = (overrides = {}) => ({
    openLine: jest.fn(),
    removeLine: jest.fn(),
    changeQuantity: jest.fn(),
    addToStore: jest.fn(),
    changeTips: jest.fn(),
    ...overrides,
});

// The cart's own screen; `trailing` is the review's disabled quantity where given.
const renderCart = ({
    actions = actionsOf(),
    disabled = false,
    stores = [STORE],
    trailing = <Cart.LineQuantity />,
    storeHeader = <Cart.StoreHeader />,
} = {}) =>
    render(
        <Cart.Provider actions={actions} disabled={disabled}>
            <Cart.List
                stores={stores}
                renderStore={(store) => (
                    <Cart.Store store={store}>
                        <Cart.StoreSection>
                            {storeHeader}
                            <Cart.StoreSubheader />
                            <Cart.Lines renderLine={(line) => <Cart.Line line={line} trailing={trailing} />} />
                        </Cart.StoreSection>
                        <Cart.AddItem />
                        <Cart.Tips />
                    </Cart.Store>
                )}
            />
        </Cart.Provider>
    );

describe('Cart', () => {
    it('heads the store with its name and its units, and each line with its cost and options, its quantity trailing', () => {
        const tree = renderCart();
        const controls = tree.root.findAllByType(CartLineQuantityControl);

        expect(texts(tree)).toEqual(
            expect.arrayContaining(['Store A', '3 items', 'Burger', '$16.50 · Large', 'Fries', '$3.00'])
        );
        expect(controls).toHaveLength(2);
        expect(controls[0].props).toEqual(expect.objectContaining({ value: 2, minQuantity: 1, isDisabled: false }));
        expect(tree.root.findAllByType(ProductListItem)[0].props.formattedPrice).toBeUndefined();
    });

    it("changes a line's quantity through the cart's action, with the line and its store", () => {
        const actions = actionsOf();
        const tree = renderCart({ actions });

        act(() => tree.root.findAllByType(CartLineQuantityControl)[0].props.onPress(3));
        expect(actions.changeQuantity).toHaveBeenCalledWith(burger, STORE, 3);
    });

    it('trails each line with its quantity alone, no remove button, the line leaving by its swipe', () => {
        const actions = actionsOf();
        const tree = renderCart({ actions });
        expect(trailingSlotOf(tree).children).toHaveLength(1);
        expect(tree.root.findAllByProps({ testID: 'cart-line-remove' })).toHaveLength(0);

        act(() => tree.root.findAllByType(SwipeToDelete)[1].props.onSwipeableRightOpen());
        expect(actions.removeLine).toHaveBeenCalledWith(fries, STORE);
    });

    it('with its quantity disabled (the review), shows each control disabled and keeps the line pressable', () => {
        const actions = actionsOf();
        const tree = renderCart({ actions, trailing: <Cart.LineQuantity disabled /> });

        expect(tree.root.findAllByType(CartLineQuantityControl).map((control) => control.props.isDisabled)).toEqual([
            true,
            true,
        ]);
        expect(tree.root.findAllByType(ProductListItem)[0].props.disabled).toBe(false);

        act(() => tree.root.findAllByType(ProductListItem)[0].props.onPress());
        expect(actions.openLine).toHaveBeenCalledWith(burger, STORE);
    });

    it('heads each store with its row unless the host shows the store in its summary', () => {
        expect(texts(renderCart())).toContain('Store A');

        const hidden = renderCart({ storeHeader: null });
        expect(texts(hidden)).not.toContain('Store A');
        expect(texts(hidden)).toEqual(expect.arrayContaining(['Burger', 'Fries']));

        // In the summary, outside any Cart.Store, the host hands it the store's vendor.
        expect(texts(render(<Cart.StoreHeader vendor={VENDOR} />))).toContain('Store A');
    });

    it('draws no divider between lines', () => {
        const tree = renderCart();

        expect(tree.root.findAllByType(ListDivider)).toHaveLength(0);
    });

    it("draws the trailing piece in the style Paper hands the row's trailing element", () => {
        const tree = renderCart();
        expect(StyleSheet.flatten(trailingSlotOf(tree).props.style)).toEqual(
            expect.objectContaining({ marginLeft: 16 })
        );
    });

    it('keys every store apart, so the list draws no duplicate keys', () => {
        const other = { ...STORE, vendor: { ...VENDOR, id: 'store-b' } };
        const tree = renderCart({ stores: [STORE, other, { ...STORE, cartIndustryId: 'Grocery' }] });
        const { keyExtractor, data } = tree.root.findByType(FlatList).props;

        expect(new Set(data.map((entry) => keyExtractor(entry))).size).toBe(3);
    });

    it("adds to the store through the cart's action", () => {
        const actions = actionsOf();
        const tree = renderCart({ actions });

        act(() => tree.root.findByType(ButtonWrapper).props.onPress());
        expect(actions.addToStore).toHaveBeenCalledWith(STORE);
    });

    it("keeps one line's swipe from blocking another line's press", () => {
        const actions = actionsOf();
        const tree = renderCart({ actions });
        const [burgerSwipe] = tree.root.findAllByType(SwipeToDelete);

        act(() => burgerSwipe.props.handleSwipeChange(false));
        act(() => tree.root.findAllByType(ProductListItem)[0].props.onPress());
        act(() => tree.root.findAllByType(ProductListItem)[1].props.onPress());

        expect(actions.openLine).toHaveBeenCalledTimes(1);
        expect(actions.openLine).toHaveBeenCalledWith(fries, STORE);
    });

    it("draws the store's tips only where the server offers them, chosen through the cart's action", () => {
        const actions = actionsOf();
        expect(renderCart({ actions }).root.findAllByType(TipsFilter)).toHaveLength(0);

        const tree = renderCart({ actions, stores: [{ ...STORE, tipsFilter: TIPS }] });
        const tips = tree.root.findByType(TipsFilter);

        expect(tips.props).toEqual(expect.objectContaining({ selectedTipsPercentIndex: 1, isDisabled: false }));
        act(() => tips.props.onTipsPercentPress(0));
        expect(actions.changeTips).toHaveBeenCalledWith(expect.objectContaining({ vendor: VENDOR }), 0);
    });

    it('disables every action of the cart while its order is on its way', () => {
        const tree = renderCart({ disabled: true, stores: [{ ...STORE, tipsFilter: TIPS }] });

        expect(tree.root.findAllByType(ProductListItem).every((row) => row.props.disabled)).toBe(true);
        expect(tree.root.findAllByType(SwipeToDelete).every((swipe) => swipe.props.enabled === false)).toBe(true);
        expect(tree.root.findAllByType(CartLineQuantityControl).every((control) => control.props.isDisabled)).toBe(
            true
        );
        expect(tree.root.findByType(ButtonWrapper).props.isDisabled).toBe(true);
        expect(tree.root.findByType(TipsFilter).props.isDisabled).toBe(true);
    });

    it('draws a piece disabled where the host gives no action for it', () => {
        const tree = renderCart({ actions: {} });

        expect(tree.root.findAllByType(CartLineQuantityControl).every((control) => control.props.isDisabled)).toBe(
            true
        );
        expect(tree.root.findByType(ButtonWrapper).props.isDisabled).toBe(true);
        expect(tree.root.findAllByType(SwipeToDelete).every((swipe) => swipe.props.enabled === false)).toBe(true);
    });

    it('disables the quantity of a line out of stock', () => {
        const tree = renderCart({
            stores: [{ ...STORE, data: [{ ...fries, availability: { isOutofStock: true } }] }],
        });

        expect(tree.root.findByType(CartLineQuantityControl).props.isDisabled).toBe(true);
    });

    it('says why a line is refused once, before its cost, in the error color', () => {
        const tree = renderCart({
            stores: [
                {
                    ...STORE,
                    data: [{ ...fries, availability: { isOutofStock: true }, refusedText: 'No longer available' }],
                },
            ],
        });
        const row = tree.root.findByType(ProductListItem).props;

        expect(row).toMatchObject({ formattedQuantity: 'No longer available', isOutofStock: false });
        expect(row.descriptionStyle).toEqual({ color: appTheme.colors.error });
    });

    it("sums the cart up as the review's receipt closes: its subtotal alone, no count, no divider", () => {
        const tree = render(<Cart.Summary store={{ cartQuantity: 3, total: { formattedValue: '$17.00' } }} />);

        expect(texts(tree)).toEqual(['Subtotal', '$17.00']);
        expect(tree.root.findAllByType(ListDivider)).toHaveLength(0);
    });

    it('shows an empty cart with its way back to the stores', () => {
        const onStartShopping = jest.fn();
        const tree = render(<Cart.Empty onStartShopping={onStartShopping} />);

        expect(texts(tree)).toEqual(expect.arrayContaining(['Your cart is empty', 'Start shopping']));
        act(() => tree.root.findByType(Button).props.onPress());
        expect(onStartShopping).toHaveBeenCalledTimes(1);
    });

    it("draws an order's line with its units, its unit price and one row per option with its price", () => {
        const tree = render(<OrderProductList products={[burger]} quantity={2} />);

        expect(texts(tree)).toEqual(expect.arrayContaining(['Burger', '$7.00', 'Large', '$2.50']));
    });
});
