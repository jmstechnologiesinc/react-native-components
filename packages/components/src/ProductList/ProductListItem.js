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
import { IMAGE_SIZE, imageKitListImage, imageKitListImagelqip } from '../utils';

// `selected`: the product the detail beside the catalog shows (MD3 list-detail), marked as any selected row.
// `descriptionStyle`: Paper's, for a row whose supporting text reports a problem (a cart line it cannot order as it is,
// in the error color; owner, 2026-12-04). The catalog passes none. `disabled`: the row cannot be pressed while the
// order it belongs to is on its way (owner, 2026-12-06). `right`: Paper's, the row's trailing element (the M3 kit's
// trailing slot: a cart line's quantity selector; owner, 2026-12-07 REV 3 and 2026-12-08). The catalog passes none.
const ProductListItem = ({
    title,
    photo,
    description,
    formattedPrice,
    cartQuantity,
    isOutofStock,
    formattedQuantity,
    left,
    right,
    selected = false,
    descriptionStyle,
    disabled = false,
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
            descriptionStyle={descriptionStyle}
            metaTitle={formattedPrice}
            metaQuantity={cartQuantity}
            disabled={disabled}
            onPress={onPress}
            left={left}
            right={right}
            // `photo` is the product's first photo (`{ path, kind, … }`), fetched at the size it is drawn at, with its
            // 40 px placeholder (every public photo's, owner 2026-12-04).
            photo={photo ? imageKitListImage(photo, IMAGE_SIZE.listPhoto) : undefined}
            photoLqip={photo ? imageKitListImagelqip(photo, IMAGE_SIZE.listPhoto) : undefined}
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
        prevProps.selected !== nextProps.selected ||
        prevProps.descriptionStyle !== nextProps.descriptionStyle ||
        prevProps.right !== nextProps.right ||
        prevProps.disabled !== nextProps.disabled
    ) {
        return false;
    }

    return true;
}

export default React.memo(ProductListItem, areEqual);
