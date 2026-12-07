import React from 'react';

import { FlatList, View } from 'react-native';

import { usePaneContext } from '../Layout/PaneContext';
import CartListItem from './CartListItem';

const keyExtractor = (productItem) => productItem.key || productItem.id;

const CartList = ({
    title,
    checkoutTitle,
    addTitle,
    sections,
    showProductDescription,
    onAdd,
    onDelete,
    onEdit,
    onCheckout,
    onQuantityChange,
    renderTips,
    isDisabled = false,
    listHeaderComponent,
    listFooterComponent,
    listBottomComponent,
    listFooterComponentStyle,
    ...props
}) => {
    // In a pane the layout scrolls (`inLayoutScroll`) the list keeps its height and never scrolls itself: React Native's
    // rule for a list inside a scroll view of the same direction.
    const { inLayoutScroll } = usePaneContext();
    return (
        <>
            <FlatList
                scrollEnabled={!inLayoutScroll}
                {...props}
                data={sections}
                keyExtractor={keyExtractor}
                renderItem={({ item }) => (
                    <CartListItem
                        title={title}
                        checkoutTitle={checkoutTitle}
                        addTitle={addTitle}
                        showProductDescription={showProductDescription}
                        item={item}
                        renderTips={renderTips}
                        isDisabled={isDisabled}
                        onAdd={onAdd}
                        onDelete={onDelete}
                        onEdit={onEdit}
                        onCheckout={onCheckout}
                        onQuantityChange={onQuantityChange}
                    />
                )}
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
