import React, { useCallback } from 'react';

import { FlatList } from 'react-native';

import { usePaneContext } from '../Layout/PaneContext';
import { cartEntryKey } from './cartLineModel';

/**
 * The cart's list: one entry per store, each drawn as the host composes it (`renderStore(store)`, React Native's
 * `renderItem` for one store: Cart.Store and its pieces). In a pane the layout scrolls (`inLayoutScroll`) the list keeps
 * its height and never scrolls itself: React Native's rule for a list inside a scroll view of the same direction. Where
 * the list scrolls itself (panes side by side), what the screen shows above the stores goes in its
 * `ListHeaderComponent`, so it scrolls with them. Every other prop is FlatList's.
 *
 * @param {{stores: object[], renderStore: (store: object) => React.ReactNode}} props `stores` the cart's stores only
 *     (a formatted cart list's titles left out: isCartStore)
 */
const CartList = ({ stores, renderStore, ...props }) => {
    const { inLayoutScroll } = usePaneContext();

    const renderItem = useCallback(({ item }) => renderStore(item), [renderStore]);

    return (
        <FlatList
            scrollEnabled={!inLayoutScroll}
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            {...props}
            data={stores}
            keyExtractor={cartEntryKey}
            renderItem={renderItem}
        />
    );
};

export default CartList;
