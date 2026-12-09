import React, { useCallback, useMemo, useState } from 'react';

import { action } from '@storybook/addon-actions';

import { setI18nConfig } from '../Localization/Localization';
import Cart from '.';
import {
    BENTO_NO_PHOTO,
    FRIES,
    FRIES_OUT_OF_STOCK,
    NUGGETS_AT_MOST,
    NUGGETS_MEAL,
    NUGGETS_REFUSED,
    NUGGETS_WITH_SAUCES,
    OTHER_STORE,
    STORE,
    STORE_WITHOUT_PHOTO,
    TIPS_FILTER,
    withTotals,
} from './mockData';

// Every piece of the cart on its own, then the compositions its screens draw (the cart, the review, the review while
// its order is placed). The compositions are live: a quantity changes, a swiped line leaves, a tip is chosen; opening a
// line or its store, which leave the cart, show in the actions panel.
setI18nConfig();

export default {
    title: 'packages/Cart',
};

// What leaves the cart (a line's product view, its store, the stores) is the host's navigation.
const NAVIGATION_ACTIONS = Object.freeze({
    openLine: action('openLine'),
    addToStore: action('addToStore'),
});

const ALL_ACTIONS = Object.freeze({
    ...NAVIGATION_ACTIONS,
    removeLine: action('removeLine'),
    changeQuantity: action('changeQuantity'),
    changeTips: action('changeTips'),
});

// A store's cart that changes as the app's does: its lines' quantities and removals, its tip.
const useStoryCart = (initialStores) => {
    const [stores, setStores] = useState(initialStores);

    const updateStore = useCallback(
        (store, update) =>
            setStores((current) =>
                current.map((entry) => (entry.vendor.id === store.vendor.id ? update(entry) : entry))
            ),
        []
    );

    const actions = useMemo(
        () => ({
            ...NAVIGATION_ACTIONS,
            changeQuantity: (line, store, quantity) =>
                updateStore(store, (entry) => ({
                    ...entry,
                    data: entry.data.map((item) =>
                        item.cartId === line.cartId ? { ...item, cartQuantity: quantity } : item
                    ),
                })),
            removeLine: (line, store) =>
                updateStore(store, (entry) => ({
                    ...entry,
                    data: entry.data.filter((item) => item.cartId !== line.cartId),
                })),
            changeTips: (store, tipsIndex) =>
                updateStore(store, (entry) => ({
                    ...entry,
                    tipsFilter: { ...entry.tipsFilter, selectedTipsPercentIndex: tipsIndex },
                })),
        }),
        [updateStore]
    );

    return { stores: stores.filter((store) => store.data.length > 0), actions };
};

// One piece inside its cart and store, as a screen composes it.
const InStore = ({ store = STORE, actions = ALL_ACTIONS, disabled = false, children }) => (
    <Cart.Provider actions={actions} disabled={disabled}>
        <Cart.Store store={store}>{children}</Cart.Store>
    </Cart.Provider>
);

const QUANTITY = <Cart.LineQuantity />;
const QUANTITY_DISABLED = <Cart.LineQuantity disabled />;

// --- The store's pieces ---

export const StoreHeader = () => (
    <InStore>
        <Cart.StoreHeader />
    </InStore>
);

export const StoreHeaderWithoutPhoto = () => (
    <InStore store={STORE_WITHOUT_PHOTO}>
        <Cart.StoreHeader />
    </InStore>
);

export const StoreSubheader = () => (
    <InStore>
        <Cart.StoreSubheader />
    </InStore>
);

export const AddItem = () => (
    <InStore>
        <Cart.AddItem />
    </InStore>
);

export const Tips = () => {
    const { stores, actions } = useStoryCart([{ ...STORE, tipsFilter: TIPS_FILTER }]);
    return (
        <InStore store={stores[0]} actions={actions}>
            <Cart.Tips />
        </InStore>
    );
};

// --- The line and its pieces ---

export const Line = () => (
    <InStore>
        <Cart.Line line={NUGGETS_MEAL} trailing={QUANTITY} />
    </InStore>
);

export const LineWithOptions = () => (
    <InStore>
        <Cart.Line line={NUGGETS_WITH_SAUCES} trailing={QUANTITY} />
    </InStore>
);

export const LineOutOfStock = () => (
    <InStore>
        <Cart.Line line={FRIES_OUT_OF_STOCK} trailing={QUANTITY} />
    </InStore>
);

export const LineRefusedByTheServer = () => (
    <InStore>
        <Cart.Line line={NUGGETS_REFUSED} trailing={QUANTITY} />
    </InStore>
);

export const LineLongTitleWithoutPhoto = () => (
    <InStore store={STORE_WITHOUT_PHOTO}>
        <Cart.Line line={BENTO_NO_PHOTO} trailing={QUANTITY} />
    </InStore>
);

export const LineWhileTheOrderIsPlaced = () => (
    <InStore disabled>
        <Cart.Line line={NUGGETS_MEAL} trailing={QUANTITY} />
    </InStore>
);

export const LineQuantityAtItsLeast = () => (
    <InStore>
        <Cart.Line line={FRIES} trailing={QUANTITY} />
    </InStore>
);

export const LineQuantityAtItsMost = () => (
    <InStore>
        <Cart.Line line={NUGGETS_AT_MOST} trailing={QUANTITY} />
    </InStore>
);

export const LineQuantityDisabled = () => (
    <InStore>
        <Cart.Line line={NUGGETS_MEAL} trailing={QUANTITY_DISABLED} />
    </InStore>
);

export const LineOptions = () => <Cart.LineOptions line={NUGGETS_WITH_SAUCES} />;

// --- The cart's other pieces ---

export const Summary = () => <Cart.Summary store={withTotals(STORE)} />;

// The summary beside the lines, headed by the store instead of them (owner, 2026-12-08: «the store should be on the
// summary box»): the store's row outside any Cart.Store, handed its vendor.
export const SummaryWithItsStore = () => (
    <>
        <Cart.StoreHeader vendor={STORE.vendor} />
        <Cart.Summary store={withTotals(STORE)} />
    </>
);

export const Empty = () => <Cart.Empty onStartShopping={action('onStartShopping')} />;

// --- The screens' compositions ---

const CartStoreComposition = ({ store, trailing }) => (
    <Cart.Store store={store}>
        <Cart.StoreSection>
            <Cart.StoreHeader />
            <Cart.StoreSubheader />
            <Cart.Lines renderLine={(line) => <Cart.Line line={line} trailing={trailing} />} />
        </Cart.StoreSection>
        <Cart.AddItem />
        <Cart.Tips />
    </Cart.Store>
);

const renderCartStore = (store) => <CartStoreComposition store={store} trailing={QUANTITY} />;
const renderReviewStore = (store) => <CartStoreComposition store={store} trailing={QUANTITY_DISABLED} />;

/** The cart's screen: its lines' quantities change, a swiped line leaves, the summary follows. */
export const CartScreen = () => {
    const { stores, actions } = useStoryCart([STORE]);

    return stores.length ? (
        <Cart.Provider actions={actions}>
            <Cart.List
                stores={stores}
                renderStore={renderCartStore}
                ListFooterComponent={<Cart.Summary store={withTotals(stores[0])} />}
            />
        </Cart.Provider>
    ) : (
        <Cart.Empty onStartShopping={action('onStartShopping')} />
    );
};

/** Several stores in one cart: each its own group, keyed apart. */
export const CartWithSeveralStores = () => {
    const { stores, actions } = useStoryCart([STORE, OTHER_STORE]);

    return (
        <Cart.Provider actions={actions}>
            <Cart.List stores={stores} renderStore={renderCartStore} />
        </Cart.Provider>
    );
};

/** The review: the quantities shown, disabled; the store's tips chosen. */
export const ReviewScreen = () => {
    const { stores, actions } = useStoryCart([{ ...STORE, tipsFilter: TIPS_FILTER }]);

    return (
        <Cart.Provider actions={actions}>
            <Cart.List stores={stores} renderStore={renderReviewStore} />
        </Cart.Provider>
    );
};

/** The review while its order is placed: every action of the cart disabled. */
export const ReviewWhileTheOrderIsPlaced = () => (
    <Cart.Provider actions={ALL_ACTIONS} disabled>
        <Cart.List stores={[{ ...STORE, tipsFilter: TIPS_FILTER }]} renderStore={renderReviewStore} />
    </Cart.Provider>
);

/** A review line the server refused, and one out of stock: their supporting text in the error color. */
export const ReviewWithProblems = () => (
    <Cart.Provider actions={ALL_ACTIONS}>
        <Cart.List
            stores={[{ ...STORE, data: [NUGGETS_REFUSED, FRIES_OUT_OF_STOCK, NUGGETS_MEAL] }]}
            renderStore={renderReviewStore}
        />
    </Cart.Provider>
);
