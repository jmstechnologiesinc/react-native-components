import React, { memo } from 'react';

import { calculateCartProductListQuantity } from '@jmstechnologiesinc/cart';
import { plurulize } from '@jmstechnologiesinc/commons';

import ListSubheader from '../List/ListSubheader';
import { localized } from '../Localization/Localization';
import { useCartStore } from './CartContext';

/**
 * The title over a store's lines (owner, 2026-12-04: «the menu item below the store must be inside a section with a
 * title»), worded as the order's own (Order.ProductList: «N items»), counting their units.
 */
const CartStoreSubheader = () => {
    const store = useCartStore();
    const count = calculateCartProductListQuantity(store.data ?? []);

    return <ListSubheader>{`${count} ${plurulize(localized('order.item'), count)}`}</ListSubheader>;
};

export default memo(CartStoreSubheader);
