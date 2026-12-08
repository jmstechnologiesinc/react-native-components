import React, { memo } from 'react';

import { calculateCartProductListQuantity } from '@jmstechnologiesinc/cart';
import { getMainPhoto, MATERIAL_ICONS, plurulize } from '@jmstechnologiesinc/commons';

import * as JMSList from '../List/List';
import ListSection from '../List/ListSection';
import ListSubheader from '../List/ListSubheader';
import { localized } from '../Localization/Localization';
import { orderLeadingOf } from '../Order/OrderHistoryOrderItem';
import { AVATAR_SIZE } from '../utils';

/**
 * One store's cart as one list group, its lines composed by the host (`children`: Cart.Line for each).
 *
 * The group's spacing (Paper's List.Section, 8 dp above and below) sets it apart from what is around it, as every
 * other group (owner, 2026-12-04: «it should use the spaces of the system»). It is headed by the store as a list item
 * with its avatar and its name beside it (owner, 2026-12-08: «make the vendor into an avatar with the title at the
 * right»; cart brief §7: no large cover image, no card): the avatar is the one an order's row leads with
 * (orderLeadingOf: the store's logo, else its main photo, else the store icon), at Paper's Avatar default, 64 dp
 * (react-native-paper 5.15.5 Avatar.Image/Icon `defaultSize`; owner, 2026-12-08: «the vendor avatar make it the biggest
 * version according to react native paper approved size»), the name in title large. Then its lines under their title
 * (owner, 2026-12-04: «the menu item below the store must be inside a section with a title»), worded as the order's
 * own (Order.ProductList: «N items»). No divider between lines (owner, 2026-12-08: «remove the border»).
 *
 * @param {{store: {vendor: {title: string, logo?: object, photos?: object[]}, data?: object[]},
 *     children?: React.ReactNode}} props `store` one entry of the cart's list; `data` its lines, counted in the title
 */
const CartStore = ({ store, children }) => {
    const { vendor } = store;
    const lineCount = calculateCartProductListQuantity(store.data ?? []);

    return (
        <ListSection>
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
            <ListSubheader>{`${lineCount} ${plurulize(localized('order.item'), lineCount)}`}</ListSubheader>
            {children}
        </ListSection>
    );
};

export default memo(CartStore);
