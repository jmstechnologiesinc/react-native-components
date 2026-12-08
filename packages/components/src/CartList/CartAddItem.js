import React, { memo } from 'react';

import ButtonWrapper from '../ButtonWrapper/ButtonWrapper';

/**
 * «Add item» under a store's lines: back to the store to add another of its products (ButtonWrapper, the list's own
 * action under its rows).
 *
 * @param {{title: string, store: object, onPress?: (store: object) => void, disabled?: boolean}} props
 */
const CartAddItem = ({ title, store, onPress, disabled = false }) => (
    <ButtonWrapper title={title} isDisabled={disabled} onPress={() => onPress?.(store)} />
);

export default memo(CartAddItem);
