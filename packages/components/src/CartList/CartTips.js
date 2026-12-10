import React, { memo, useCallback } from 'react';

import TipsFilter from '../TipsFilter/TipsFilter';
import { useCartContext, useCartStore } from './CartContext';

/**
 * A store's tips, under it, where the server offers them (the review's breakdown gives the store a `tipsFilter`); it
 * draws nothing otherwise. A tip is chosen through the cart's `changeTips`, and kept as chosen while the cart is
 * disabled (owner, 2026-12-06).
 */
const CartTips = () => {
    const { actions, disabled } = useCartContext();
    const store = useCartStore();

    const choose = useCallback((tipsIndex) => actions.changeTips?.(store, tipsIndex), [actions, store]);

    if (!store.tipsFilter) return null;

    const { description, options, selectedTipsPercentIndex } = store.tipsFilter;

    return (
        <TipsFilter
            description={description}
            options={options}
            selectedTipsPercentIndex={selectedTipsPercentIndex}
            isDisabled={disabled || !actions.changeTips}
            onTipsPercentPress={choose}
        />
    );
};

export default memo(CartTips);
