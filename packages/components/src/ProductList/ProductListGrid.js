import React from 'react';

import { isLargeOrWider } from '../Layout/metrics';
import ListSubheader from '../List/ListSubheader';
import { useWindowSizeClass } from '../Layout/useWindowSizeClass';
import StickySectionList from '../StickySectionList/StickySectionList';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import ProductListCard from './ProductListCard';
import ProductListHorizontalCard from './ProductListHorizontalCard';

const keyExtractor = (productItem) => productItem.id;

// The server's word on a product it cannot sell now because its menu is closed (functions/inventory/orderability.js,
// ORDER_REFUSAL.menuClosed): one word in the card's data, beside the price (messaging program A2, report §4).
const isMenuClosed = (productItem) =>
    productItem.orderability?.canOrder === false && productItem.orderability.reason === 'menuClosed';

// MD3's list subheader height, as ProductList.Sticky's category headers.
const SUBHEADER_STYLE = { height: 48 };

/**
 * The narrowest a product card's column is, in dp: the product card component's width in Google's Android Adaptive UI
 * Samples (Figma 27:47181, 160). With the system's feed gap (8) it gives the samples' compact and medium columns: 2 on
 * a phone, 3 on a medium window, 2 in a list beside the preview panel.
 */
export const PRODUCT_CARD_MIN_WIDTH = 160;

/**
 * A large window's: the size L card the sample's large list-detail grid lays out (Figma 290:16199, 244 wide, its photo
 * 220), which gives its 3 columns in the 748 dp list (Figma 290:16198) and more only where a wider list fits them.
 */
export const LARGE_PRODUCT_CARD_MIN_WIDTH = 244;

/**
 * The narrowest a horizontal menu card's column is, in dp: the horizontal card's width in the samples (MediaCard,
 * Figma 45:6006, 328): one column on a phone, more where they fit.
 */
export const HORIZONTAL_CARD_MIN_WIDTH = 328;

/** The cards a grid lays out: the samples' product card, or the horizontal menu card (ProductList.HorizontalCard). */
export const GRID_VARIANT = Object.freeze({ card: 'card', horizontal: 'horizontal' });

/**
 * The catalog as the adaptive product grid of Google's Android Adaptive UI Samples, Shopping (Figma 293:38364): the same
 * sections, sticky tabs and headers as ProductList.Sticky (StickySectionList), each section's products a feed of
 * product cards (ProductList.Card) laid out by the system's feed columns in the width its pane gives it, so it follows a
 * resized window, a rail opening and the detail pane opening or closing, with no width of its own.
 *
 * As in the sample, a grid alone shows unpadded cards and a grid beside the product's preview shows `padded` ones, the
 * selected one filled; its cards are the samples' size S on compact and medium windows and size L, in wider columns,
 * on large and extra-large ones (the window's size class), unless `size` says otherwise.
 *
 * `variant` GRID_VARIANT.horizontal lays out horizontal menu cards instead (a restaurant's menu, owner 2026-12-03:
 * food photos fill a 3:2 frame cut around the dish, and the card shows two lines of description); `padded` and `size`
 * are the product card's only.
 *
 * @param {{sections: Array<{id?: string, title: string, data: object[]}>, isSelected?: (item: object) => boolean,
 *     onPress: (item: object) => void, productItemQuantityMapping?: Object<string, number>, variant?: string,
 *     padded?: boolean, size?: 'L'|'S', listHeaderComponent?: React.ReactNode}} props the products and the cart's
 *     quantities by product id as ProductList.Sticky takes them (each quantity a badge on its card's photo, or at a
 *     horizontal card's bottom line's end)
 */
const ProductListGrid = ({
    sections,
    isSelected,
    onPress,
    productItemQuantityMapping,
    variant = GRID_VARIANT.card,
    padded = false,
    size,
    onContentOffsetYScroll,
    contentOffsetY,
    ...props
}) => {
    const { spacing } = useAppTheme();
    const { sizeClass } = useWindowSizeClass();
    const cardSize = size ?? (isLargeOrWider(sizeClass) ? 'L' : 'S');
    const horizontal = variant === GRID_VARIANT.horizontal;
    const cardMinWidth = cardSize === 'L' ? LARGE_PRODUCT_CARD_MIN_WIDTH : PRODUCT_CARD_MIN_WIDTH;
    // The photo is the card's width less the padded card's padding on both sides.
    const inset = padded ? 2 * spacing.x3 : 0;

    return (
        <StickySectionList
            {...props}
            sections={sections}
            columnMinWidth={horizontal ? HORIZONTAL_CARD_MIN_WIDTH : cardMinWidth}
            keyExtractor={keyExtractor}
            onContentOffsetYScroll={onContentOffsetYScroll}
            contentOffsetY={contentOffsetY}
            renderSectionHeader={({ section: { title } }) => (
                <ListSubheader style={SUBHEADER_STYLE}>{title}</ListSubheader>
            )}
            renderItem={({ item, width }) =>
                horizontal ? (
                    <ProductListHorizontalCard
                        title={item.title}
                        photo={item.photo}
                        description={item.description}
                        formattedPrice={item.price?.formattedValue}
                        isOutofStock={item.availability?.isOutofStock}
                        isMenuClosed={isMenuClosed(item)}
                        cartQuantity={productItemQuantityMapping?.[item.id]}
                        selected={Boolean(isSelected?.(item))}
                        onPress={() => onPress(item)}
                        testID={`product-card-${item.id}`}
                    />
                ) : (
                    <ProductListCard
                        title={item.title}
                        photo={item.photo}
                        photoWidth={width - inset}
                        formattedPrice={item.price?.formattedValue}
                        supportingText={
                            item.availability?.isOutofStock
                                ? localized('outOfStock')
                                : isMenuClosed(item)
                                ? localized('menuClosed')
                                : undefined
                        }
                        cartQuantity={productItemQuantityMapping?.[item.id]}
                        padded={padded}
                        size={cardSize}
                        selected={Boolean(isSelected?.(item))}
                        onPress={() => onPress(item)}
                        testID={`product-card-${item.id}`}
                    />
                )
            }
        />
    );
};

export default ProductListGrid;
