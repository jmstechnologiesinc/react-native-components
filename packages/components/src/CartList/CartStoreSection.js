import React from 'react';

import ListSection from '../List/ListSection';

/**
 * A store's list group: its header, its lines' title and its lines (`children`: Cart.StoreHeader, Cart.StoreSubheader,
 * Cart.Lines). The group's spacing (Paper's List.Section, 8 dp above and below) sets it apart from what is around it,
 * «Add item» under it included, as every other group (owner, 2026-12-04: «it should use the spaces of the system»). No
 * divider between lines (owner, 2026-12-08: «remove the border»).
 *
 * @param {{children: React.ReactNode}} props
 */
const CartStoreSection = ({ children }) => <ListSection>{children}</ListSection>;

export default CartStoreSection;
