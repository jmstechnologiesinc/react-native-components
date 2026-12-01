import React from 'react';

import { List, Divider } from 'react-native-paper';

import StickySectionList from '../StickySectionList/StickySectionList';
import ProductListItem from './ProductListItem';

const keyExtractor = (productItem) => productItem.id;

// MD3's list subheader height, so every category header is the same height whatever its text.
const SUBHEADER_STYLE = { height: 48 };

const ProductListSticky = ({
    sections,
    renderSectionFooter,
    productItemQuantityMapping,
    fulfillmentMethodFilter,
    onPress,
    onContentOffsetYScroll,
    contentOffsetY,
    ...props
}) => (
    <StickySectionList
        {...props}
        sections={sections}
        renderSectionHeader={({ section: { title } }) => (
            <List.Subheader style={SUBHEADER_STYLE}>{title}</List.Subheader>
        )}
        renderSectionFooter={renderSectionFooter}
        ItemSeparatorComponent={() => <Divider horizontalInset />}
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
