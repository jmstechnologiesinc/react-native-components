import React, { useMemo } from 'react';

import { CartContext, NO_ACTIONS } from './CartContext';

/**
 * Gives the cart's pieces under it the host's actions and whether the cart is locked (CartContext). The value keeps its
 * identity while both do, so the memoized lines are not drawn again for it: a host hands actions that keep theirs.
 *
 * @param {{actions?: import('./CartContext').CartActions, disabled?: boolean, children: React.ReactNode}} props
 *     `disabled` while the cart's order is on its way (owner, 2026-12-06)
 */
const CartProvider = ({ actions = NO_ACTIONS, disabled = false, children }) => {
    const value = useMemo(() => ({ actions, disabled }), [actions, disabled]);

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export default CartProvider;
