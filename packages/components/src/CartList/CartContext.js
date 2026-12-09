import { createContext, useContext } from 'react';

/**
 * What the cart's pieces share, so a screen composes them without handing each one its handlers, its store or its line
 * (the layout's own contexts do the same: Layout/PaneContext.js).
 *
 * - The cart (Cart.Provider): its `actions`, one convention for all of them, each getting the line and its store, or
 *   the store: `openLine(line, store)`, `removeLine(line, store)`, `changeQuantity(line, store, quantity)`,
 *   `addToStore(store)`, `changeTips(store, tipsIndex)`; and `disabled`, every action of the cart off while its order
 *   is on its way (owner, 2026-12-06). A piece whose action the host does not give is drawn disabled.
 * - The store (Cart.Store): the cart's entry for one store (`vendor`, `cartIndustryId`, its lines in `data`).
 * - The line (Cart.Line): the line its pieces draw (its trailing control).
 */

/** @typedef {{openLine?: Function, removeLine?: Function, changeQuantity?: Function, addToStore?: Function,
 *     changeTips?: Function}} CartActions */

export const NO_ACTIONS = Object.freeze({});

export const CartContext = createContext(Object.freeze({ actions: NO_ACTIONS, disabled: false }));
CartContext.displayName = 'CartContext';

export const CartStoreContext = createContext(null);
CartStoreContext.displayName = 'CartStoreContext';

export const CartLineContext = createContext(null);
CartLineContext.displayName = 'CartLineContext';

/** @returns {{actions: CartActions, disabled: boolean}} */
export const useCartContext = () => useContext(CartContext);

/** @returns {object | null} the store whose pieces are drawn */
export const useCartStore = () => useContext(CartStoreContext);

/** @returns {object | null} the line whose pieces are drawn */
export const useCartLine = () => useContext(CartLineContext);
