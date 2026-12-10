import React, { memo, useCallback } from 'react';

import { useCartContext, useCartLine, useCartStore } from './CartContext';
import CartLineQuantityControl from './CartLineQuantityControl';

/**
 * A cart line's quantity, its row's trailing piece (Cart.Line `trailing`): the line's quantity control
 * (CartLineQuantityControl) for the line it sits in, changed through the cart's `changeQuantity`. Its least is one: a
 * line leaves the cart by its swipe, never by − (owner, 2026-12-07); its most is the line's stock. `disabled` shows its
 * count, disabled, the line still pressable (the review; owner, 2026-12-08: «on the checkout page make the quantity
 * button disable»); it is also disabled while the cart is, while the line is out of stock, and where the host gives no
 * `changeQuantity`.
 *
 * @param {{disabled?: boolean}} props
 */
const CartLineQuantity = ({ disabled = false }) => {
    const { actions, disabled: cartDisabled } = useCartContext();
    const store = useCartStore();
    const line = useCartLine();

    const change = useCallback((quantity) => actions.changeQuantity?.(line, store, quantity), [actions, line, store]);

    return (
        <CartLineQuantityControl
            value={line.cartQuantity}
            minQuantity={Math.max(line.availability?.minQuantity ?? 1, 1)}
            maxQuantity={line.availability?.maxQuantity}
            isDisabled={disabled || cartDisabled || Boolean(line.availability?.isOutofStock) || !actions.changeQuantity}
            onPress={change}
        />
    );
};

export default memo(CartLineQuantity);
