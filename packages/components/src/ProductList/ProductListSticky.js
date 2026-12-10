import React from 'react';

import ListSubheader from '../List/ListSubheader';
import StickySectionList from '../StickySectionList/StickySectionList';
import ProductListItem from './ProductListItem';

const keyExtractor = (productItem) => productItem.id;

// MD3's list subheader height, so every category header is the same height whatever its text.
const SUBHEADER_STYLE = { height: 48 };

// No divider between product rows (owner, 2026-12-02): MD3 lists use them only «when a stronger visual separation is
// necessary» (m3.material.io/components/lists/guidelines); the rows' photos and lines already separate them.

// `isSelected(item)`: whether the detail beside the catalog shows `item` (its row is then the selected one).
const ProductListSticky = ({
    sections,
    renderSectionFooter,
    productItemQuantityMapping,
    fulfillmentMethodFilter,
    isSelected,
    onPress,
    onContentOffsetYScroll,
    contentOffsetY,
    ...props
}) => (
    <StickySectionList
        {...props}
        sections={sections}
        renderSectionHeader={({ section: { title } }) => (
            <ListSubheader style={SUBHEADER_STYLE}>{title}</ListSubheader>
        )}
        renderSectionFooter={renderSectionFooter}
        keyExtractor={keyExtractor}
        onContentOffsetYScroll={onContentOffsetYScroll}
        contentOffsetY={contentOffsetY}
        renderItem={({ item }) => (
            <ProductListItem
                id={item.id}
                uuid={item.uuid}
                photo={item.photo}
                title={item.title}
                description={item.description}
                formattedPrice={item.price.formattedValue}
                cartQuantity={productItemQuantityMapping?.[item.id]}
                isOutofStock={item.availability.isOutofStock}
                fulfillmentMethodFilter={fulfillmentMethodFilter}
                selected={Boolean(isSelected?.(item))}
                onPress={() => onPress(item)}
            />
        )}
    />
);

ProductListSticky.whyDidYouRender = true;

function areEqual(prevProps, nextProps) {
    if (
        prevProps.productItemQuantityMapping !== nextProps.productItemQuantityMapping ||
        prevProps.listHeaderComponent !== nextProps.listHeaderComponent ||
        prevProps.contentOffsetY !== nextProps.contentOffsetY
    ) {
        return false;
    }

    return true;
}

export default ProductListSticky;
