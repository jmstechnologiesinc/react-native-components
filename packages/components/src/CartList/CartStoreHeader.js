import React, { memo } from 'react';

import { getMainPhoto, MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

import * as JMSList from '../List/List';
import { orderLeadingOf } from '../Order/OrderHistoryOrderItem';
import { AVATAR_SIZE } from '../utils';
import { useCartStore } from './CartContext';

/**
 * The store a cart is from, as a list item with its avatar and its name beside it (owner, 2026-12-08: «make the vendor
 * into an avatar with the title at the right»; cart brief §7: no large cover image, no card). The avatar is the one an
 * order's row leads with (orderLeadingOf: the store's logo, else its main photo, else the store icon), at Paper's
 * Avatar default, 64 dp (react-native-paper 5.15.5 Avatar.Image/Icon `defaultSize`; owner, 2026-12-08: «the vendor
 * avatar make it the biggest version according to react native paper approved size»), the name in title large.
 *
 * It heads its store's lines, reading the store from Cart.Store; or the order's summary, where the host puts it
 * instead and hands it the store's `vendor` (owner, 2026-12-08: «the store should be on the summary box»).
 *
 * @param {{vendor?: {title: string, logo?: object, photos?: object[]}}} props `vendor` outside a Cart.Store
 */
const CartStoreHeader = ({ vendor: givenVendor }) => {
    const store = useCartStore();
    const vendor = givenVendor ?? store?.vendor;

    return (
        <JMSList.Item
            title={vendor.title}
            titleVariant="titleLarge"
            left={orderLeadingOf({
                logo: vendor.logo,
                photo: getMainPhoto(vendor.photos),
                icon: MATERIAL_ICONS.store,
                size: AVATAR_SIZE,
            })}
            testID="cart-store-header"
        />
    );
};

export default memo(CartStoreHeader);
