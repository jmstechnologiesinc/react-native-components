import React, { memo } from 'react';

import { calculateCartProductListQuantity } from '@jmstechnologiesinc/cart';
import { plurulize } from '@jmstechnologiesinc/commons';

import ListSection from '../List/ListSection';
import ListSubheader from '../List/ListSubheader';
import { localized } from '../Localization/Localization';
import CartStoreHeader from './CartStoreHeader';

/**
 * One store's cart as one list group, its lines composed by the host (`children`: Cart.Line for each).
 *
 * The group's spacing (Paper's List.Section, 8 dp above and below) sets it apart from what is around it, as every
 * other group (owner, 2026-12-04: «it should use the spaces of the system»). It is headed by the store
 * (Cart.StoreHeader), unless `headerHidden`: the host shows the store in the order's summary beside the lines instead
 * (owner, 2026-12-08: «the store should be on the summary box»). Then its lines under their title (owner, 2026-12-04:
 * «the menu item below the store must be inside a section with a title»), worded as the order's own
 * (Order.ProductList: «N items»). No divider between lines (owner, 2026-12-08: «remove the border»).
 *
 * @param {{store: {vendor: {title: string, logo?: object, photos?: object[]}, data?: object[]},
 *     headerHidden?: boolean, children?: React.ReactNode}} props `store` one entry of the cart's list; `data` its
 *     lines, counted in the title
 */
const CartStore = ({ store, headerHidden = false, children }) => {
    const lineCount = calculateCartProductListQuantity(store.data ?? []);

    return (
        <ListSection>
            {headerHidden ? null : <CartStoreHeader vendor={store.vendor} />}
            <ListSubheader>{`${lineCount} ${plurulize(localized('order.item'), lineCount)}`}</ListSubheader>
            {children}
        </ListSection>
    );
};

export default memo(CartStore);
