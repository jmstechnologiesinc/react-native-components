import React from 'react';

import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

import MediaCard from '../MediaCard/MediaCard';
import { localized } from '../Localization/Localization';

/**
 * A menu item as a horizontal card: a **Daxir commerce adaptation** of the horizontal video card of Google's Android
 * Adaptive UI Samples (MediaCard, Figma 45:6006), not a Google restaurant component. The card keeps the sample's
 * structure, photo slot and spacing; the video's subtitle becomes the item's description (two lines) and its duration
 * and views line the price and availability. No playback controls or media metadata. An item without a photo drops the
 * photo's slot, so its text takes the card (as a list item without an image starts at its padding).
 *
 * @param {{title: string, photo?: string|object, description?: string, formattedPrice?: string,
 *     isOutofStock?: boolean, isMenuClosed?: boolean, formattedQuantity?: string, cartQuantity?: number,
 *     selected?: boolean, onPress?: () => void, testID?: string}} props the fields ProductList.Item takes;
 *     `isMenuClosed` adds the word «Closed» beside the price (a menu the server says is closed); `cartQuantity` the item's units
 *     in the cart, at the bottom line's trailing end after the app's cart icon, as the video card shows its views
 *     (Figma 45:6002, owner 2026-12-03); nothing when none are
 */
const ProductListHorizontalCard = ({
    title,
    photo,
    description,
    formattedPrice,
    isOutofStock = false,
    isMenuClosed = false,
    formattedQuantity,
    cartQuantity,
    selected = false,
    onPress,
    testID = 'product-horizontal-card',
}) => (
    <MediaCard
        orientation="horizontal"
        title={title}
        subtitle={description}
        subtitleLines={DESCRIPTION_LINES}
        metadata={[
            formattedPrice,
            formattedQuantity,
            isOutofStock ? localized('outOfStock') : isMenuClosed ? localized('menuClosed') : null,
        ].filter(Boolean)}
        photo={photo}
        photoKind="product"
        withMedia={Boolean(photo)}
        trailing={cartQuantity || undefined}
        trailingIcon={MATERIAL_ICONS.cart}
        selected={selected}
        onPress={onPress}
        testID={testID}
    />
);

// A menu item's description shows two lines on the card, the rest on its detail (the sample's subtitle has one).
const DESCRIPTION_LINES = 2;

export default ProductListHorizontalCard;
