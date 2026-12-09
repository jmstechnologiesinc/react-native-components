import React, { memo, useCallback } from 'react';

import ButtonWrapper from '../ButtonWrapper/ButtonWrapper';
import { localized } from '../Localization/Localization';
import { useCartContext, useCartStore } from './CartContext';

/**
 * «Add item» under a store's lines: back to the store to add another of its products (`addToStore`; ButtonWrapper, the
 * list's own action under its rows). Disabled while the cart is, and where the host gives no `addToStore`.
 */
const CartAddItem = () => {
    const { actions, disabled } = useCartContext();
    const store = useCartStore();

    const add = useCallback(() => actions.addToStore?.(store), [actions, store]);

    return <ButtonWrapper title={localized('addItem')} isDisabled={disabled || !actions.addToStore} onPress={add} />;
};

export default memo(CartAddItem);
