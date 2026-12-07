import React, { useRef } from 'react';

import { View } from 'react-native';

import { Text, Button, MD3Colors } from 'react-native-paper';
import { CART_ITEM_TYPE, calculateCartProductListQuantity } from '@jmstechnologiesinc/cart';
import { getMainPhoto, plurulize } from '@jmstechnologiesinc/commons';
import I18n from 'i18n-js';

import { CartListAttributeRows } from './CartListProductItem';
import ProductListItem from '../ProductList/ProductListItem';
import ScreenWrapper from '../ScreenWrapper';
import StoreHeader from '../StoreHeader/StoreHeader';
import SwipeToDelete from '../SwipeToDelete/SwipeToDelete';
import ListSection from '../List/ListSection';
import ListSubheader from '../List/ListSubheader';
import ButtonWrapper from '../ButtonWrapper/ButtonWrapper';
import { localized } from '../Localization/Localization';
import { appTheme } from '../Theme/appTheme';

const { dinero, toDecimal } = require('dinero.js');

// A line the cart cannot order as it is: its supporting text in the error color, as the cart had it.
const INVALID_LINE = Object.freeze({ color: MD3Colors.error50 });

/**
 * One store's cart: its header, its lines, «Add item» and its tips.
 *
 * The header is the store's (StoreHeader, the kit's detail header): its photo and name only; how the order is handed
 * over and the address are not repeated here (owner, 2026-12-04: «remueve Recogida / 1 City Hall Square…»).
 *
 * Each line is the store's own product row (ProductListItem; owner, 2026-12-04: «for the list item usa el list item»),
 * then its chosen options with their prices, at the insets and corners the system gives a list where it is drawn
 * (useListInsets); no divider between lines (owner, 2026-12-04: «remove the divder from each item»).
 */
const CartListItem = ({
    checkoutTitle,
    addTitle,
    showProductDescription,
    item,
    onAdd,
    onDelete,
    onEdit,
    onCheckout,
    renderTips,
}) => {
    const { vendor, type, description, data: productList, cartIndustryId } = item;

    // Se mantiene en true mientras no haya un swipe en curso. Al empezar a deslizar se
    // pone en false para que el onPress que se dispara al soltar el gesto no ejecute onEdit.
    // Usamos ref (lectura sincrona) en vez de estado para evitar leer un valor obsoleto del closure.
    const isSwipedRef = useRef(true);

    if (type === CART_ITEM_TYPE.emptyItem) {
        return null;
    } else if (type === CART_ITEM_TYPE.checkout) {
        return (
            <ScreenWrapper.Section
                withPaddingHorizontal
                style={{ paddingTop: appTheme.spacing.x8, paddingBottom: appTheme.spacing.x4 }}
            >
                <Button mode="contained" onPress={() => onCheckout(item.vendorIds)}>
                    {checkoutTitle}
                </Button>
            </ScreenWrapper.Section>
        );
    } else if (type === 'industryWarning') {
        return (
            <View style={{ marginTop: appTheme.spacing.x4, marginBottom: appTheme.spacing.x4 }}>
                <Text variant={'headlineMedium'}>{vendor.title}</Text>
                <Text variant={'bodyMedium'}>{description}</Text>
            </View>
        );
    } else if (type === CART_ITEM_TYPE.industryTitle) {
        return null;
    }

    const lineCount = calculateCartProductListQuantity(productList ?? []);

    return (
        <>
            {/* The store and its lines are one list group, so the group's spacing (Paper's List.Section, 8 dp above
                and below) sets it apart from what is around it, as every other group (owner, 2026-12-04: «it should
                use the spaces of the system»): the store's main photo (getMainPhoto: its first one, as its own view
                heads it) and name, then the lines under their title (owner, 2026-12-04: «the menu item below the
                store must be inside a section with a title»), worded as the order's own (Order.ProductList: «N
                items»). */}
            <ListSection>
                <StoreHeader title={vendor.title} photo={getMainPhoto(vendor.photos)} />
                <ListSubheader>{`${lineCount} ${plurulize(localized('order.item'), lineCount)}`}</ListSubheader>
                {productList?.map((product, index) => {
                    const onEditLine = () =>
                        isSwipedRef.current ? onEdit(product, item.vendor, cartIndustryId) : null;
                    return (
                        <SwipeToDelete
                            key={`swipeable-${index}`}
                            onSwipeableRightOpen={() => onDelete(vendor.id, product.cartId, cartIndustryId)}
                            handleSwipeChange={(value) => (isSwipedRef.current = value)}
                        >
                            <ProductListItem
                                title={product.title}
                                photo={product.photo}
                                description={showProductDescription ? product.description : undefined}
                                formattedPrice={I18n.l('currency', toDecimal(dinero(product.price)))}
                                cartQuantity={product.cartQuantity}
                                formattedQuantity={product.isValid === false ? product.formattedQuantity : undefined}
                                descriptionStyle={product.isValid === false ? INVALID_LINE : undefined}
                                onPress={onEditLine}
                            />
                            <CartListAttributeRows data={product} onEdit={onEditLine} />
                        </SwipeToDelete>
                    );
                })}
            </ListSection>
            <ButtonWrapper title={addTitle} onPress={() => onAdd(item.vendor, cartIndustryId)} />

            {renderTips ? renderTips(item) : null}
        </>
    );
};

export default CartListItem;
