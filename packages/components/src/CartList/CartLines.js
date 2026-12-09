import React, { Fragment } from 'react';

import { useCartStore } from './CartContext';

/**
 * The store's lines, each drawn as the host composes it (`renderLine(line)`: Cart.Line and its trailing piece), keyed
 * by its cart line id, so a line removed or brought back keeps the others' state (their swipes).
 *
 * @param {{renderLine: (line: object) => React.ReactNode}} props
 */
const CartLines = ({ renderLine }) => {
    const store = useCartStore();

    return (store.data ?? []).map((line) => <Fragment key={line.cartId}>{renderLine(line)}</Fragment>);
};

export default CartLines;
