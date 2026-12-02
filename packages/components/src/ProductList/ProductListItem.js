// material design value

// List subheaders:  48dp

// One line:  56dp
// Two line:  72dp
// Three line: 88dp

// Divider:  StyleSheet.hairlineWidth

// custom option
// height: 100

import React from 'react';

import * as JMSList from '../List/List';
import { selectedRowProps } from '../ListRow/selectedRow';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import { IMAGE_SIZE, imageKitListImage } from '../utils';

// `selected`: the product the detail beside the catalog shows (MD3 list-detail), marked as any selected row.
const ProductListItem = ({
    title,
    photo,
    description,
    formattedPrice,
    cartQuantity,
    isOutofStock,
    formattedQuantity,
    left,
    selected = false,
    onPress,
}) => {
    const { colors } = useAppTheme();
    const descriptionList = [];

    if (isOutofStock) {
        descriptionList.push(localized('outOfStock'));
    }

    if (formattedQuantity) {
        descriptionList.push(formattedQuantity);
    }

    if (description) {
        descriptionList.push(description);
    }

    return (
        // Paper's List.Item at its defaults (owner, 2026-12-02): its title, its line counts, through the system's list
        // item for the Body's insets. Its photo is the list item's leading image (ListPhoto: List.Image's 56 dp, square,
        // blurred until it loads); a row without one starts at the item's padding, as the list item draws it.
        <JMSList.Item
            {...selectedRowProps(selected, colors)}
            title={title}
            description={descriptionList}
            metaTitle={formattedPrice}
            metaQuantity={cartQuantity}
            onPress={onPress}
            left={left}
            // `photo` is the product's first photo (`{ path, kind, … }`), fetched at the size it is drawn at; a
            // thumbnail takes no placeholder.
            photo={photo ? imageKitListImage(photo, IMAGE_SIZE.listPhoto) : undefined}
        />
    );
};

ProductListItem.whyDidYouRender = true;

function areEqual(prevProps, nextProps) {
    if (
        prevProps.title !== nextProps.title ||
        prevProps.photo !== nextProps.photo ||
        prevProps.description !== nextProps.description ||
        prevProps.formattedPrice !== nextProps.formattedPrice ||
        prevProps.cartQuantity !== nextProps.cartQuantity ||
        prevProps.isOutofStock !== nextProps.isOutofStock ||
        prevProps.formattedQuantity !== nextProps.formattedQuantity ||
        prevProps.fulfillmentMethodFilter !== nextProps.fulfillmentMethodFilter ||
        prevProps.selected !== nextProps.selected
    ) {
        return false;
    }

    return true;
}

export default React.memo(ProductListItem, areEqual);
