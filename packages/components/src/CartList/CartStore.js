import React, { memo } from 'react';

import { CartStoreContext } from './CartContext';

/**
 * One store of the cart: what its pieces read their store from (`children`: Cart.StoreSection with its header and
 * lines, then Cart.AddItem, Cart.Tips). It draws nothing of its own, so the host places each piece in or after the
 * store's list group as the cart's layout has it.
 *
 * @param {{store: {vendor: object, cartIndustryId: string, data?: object[]}, children: React.ReactNode}} props `store`
 *     one entry of the cart's list; `data` its lines
 */
const CartStore = ({ store, children }) => (
    <CartStoreContext.Provider value={store}>{children}</CartStoreContext.Provider>
);

export default memo(CartStore);
