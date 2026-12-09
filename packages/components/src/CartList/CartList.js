import React, { memo, useCallback } from 'react';

import { FlatList, View } from 'react-native';

import { CART_ITEM_TYPE } from '@jmstechnologiesinc/cart';

import { usePaneContext } from '../Layout/PaneContext';
import CartAddItem from './CartAddItem';
import CartCheckoutButton from './CartCheckoutButton';
import CartLine from './CartLine';
import CartStore from './CartStore';
import { cartEntryKey } from './cartLineModel';

/**
 * The cart's default store: its lines, «Add item» and what the host puts under it (its tips, on the review), composed
 * from the cart's pieces. A host that needs another arrangement composes its own (`renderStore`).
 */
const DefaultCartStore = memo(
    ({
        store,
        addTitle,
        showProductDescription,
        disabled,
        quantityDisabled,
        storeHeaderHidden,
        onEdit,
        onDelete,
        onAdd,
        onQuantityChange,
        renderStoreFooter,
    }) => {
        const { vendor, cartIndustryId } = store;

        // The cart's handlers name the line by its store (CartListWrapper's contract); the line hands back itself.
        const editLine = useCallback(
            (line) => onEdit?.(line, vendor, cartIndustryId),
            [onEdit, vendor, cartIndustryId]
        );
        const removeLine = useCallback(
            (line) => onDelete?.(vendor.id, line.cartId, cartIndustryId),
            [onDelete, vendor, cartIndustryId]
        );
        const addLine = useCallback(() => onAdd?.(vendor, cartIndustryId), [onAdd, vendor, cartIndustryId]);
        const changeQuantity = useCallback(
            (line, quantity) => onQuantityChange(vendor.id, line.cartId, cartIndustryId, quantity),
            [onQuantityChange, vendor, cartIndustryId]
        );

        return (
            <>
                <CartStore store={store} headerHidden={storeHeaderHidden}>
                    {store.data?.map((line) => (
                        <CartLine
                            key={line.cartId}
                            line={line}
                            showDescription={showProductDescription}
                            disabled={disabled}
                            quantityDisabled={quantityDisabled}
                            onPress={editLine}
                            onRemove={removeLine}
                            onQuantityChange={onQuantityChange ? changeQuantity : undefined}
                        />
                    ))}
                </CartStore>
                <CartAddItem title={addTitle} store={store} disabled={disabled} onPress={addLine} />
                {renderStoreFooter ? renderStoreFooter(store) : null}
            </>
        );
    }
);
DefaultCartStore.displayName = 'DefaultCartStore';

/**
 * The cart's list: one entry per store, as formattedCartList groups them (an industry's title entry draws nothing; a
 * checkout entry is its button). In a pane the layout scrolls (`inLayoutScroll`) the list keeps its height and never
 * scrolls itself: React Native's rule for a list inside a scroll view of the same direction.
 *
 * Each store is the default composition (DefaultCartStore) unless the host composes its own with `renderStore(store)`
 * from the cart's pieces (Cart.Store, Cart.Line, Cart.AddItem). `renderStoreFooter(store)` draws under a store (the
 * review's tips). `onQuantityChange(vendorId, cartId, cartIndustryId, quantity)`: each line carries its quantity
 * selector. `isQuantityDisabled`: the selectors show their counts, disabled, the lines still pressable (the review;
 * owner, 2026-12-08). `isStoreHeaderHidden`: each store's lines go without its row (Cart.StoreHeader), the host
 * showing it in the order's summary (owner, 2026-12-08). `isDisabled`: every action of the cart is disabled while its
 * order is on its way (owner, 2026-12-06).
 */
const CartList = ({
    checkoutTitle,
    addTitle,
    sections,
    showProductDescription,
    onAdd,
    onDelete,
    onEdit,
    onCheckout,
    onQuantityChange,
    renderStore,
    renderStoreFooter,
    isDisabled = false,
    isQuantityDisabled = false,
    isStoreHeaderHidden = false,
    listHeaderComponent,
    listFooterComponent,
    listBottomComponent,
    listFooterComponentStyle,
    ...props
}) => {
    const { inLayoutScroll } = usePaneContext();

    const renderItem = useCallback(
        ({ item }) => {
            switch (item.type) {
                case CART_ITEM_TYPE.industryTitle:
                case CART_ITEM_TYPE.emptyItem:
                    return null;
                case CART_ITEM_TYPE.checkout:
                    return (
                        <CartCheckoutButton
                            title={checkoutTitle}
                            vendorIds={item.vendorIds}
                            disabled={isDisabled}
                            onPress={onCheckout}
                        />
                    );
                default:
                    return renderStore ? (
                        renderStore(item)
                    ) : (
                        <DefaultCartStore
                            store={item}
                            addTitle={addTitle}
                            showProductDescription={showProductDescription}
                            disabled={isDisabled}
                            quantityDisabled={isQuantityDisabled}
                            storeHeaderHidden={isStoreHeaderHidden}
                            onEdit={onEdit}
                            onDelete={onDelete}
                            onAdd={onAdd}
                            onQuantityChange={onQuantityChange}
                            renderStoreFooter={renderStoreFooter}
                        />
                    );
            }
        },
        [
            checkoutTitle,
            addTitle,
            showProductDescription,
            isDisabled,
            isQuantityDisabled,
            isStoreHeaderHidden,
            onAdd,
            onDelete,
            onEdit,
            onCheckout,
            onQuantityChange,
            renderStore,
            renderStoreFooter,
        ]
    );

    return (
        <>
            <FlatList
                scrollEnabled={!inLayoutScroll}
                {...props}
                data={sections}
                keyExtractor={cartEntryKey}
                renderItem={renderItem}
                showsVerticalScrollIndicator={false}
                showsHorizontalScrollIndicator={false}
                ListHeaderComponent={listHeaderComponent}
                ListFooterComponent={<View style={listFooterComponentStyle}>{listFooterComponent}</View>}
            />
            {listBottomComponent}
        </>
    );
};

export default CartList;
