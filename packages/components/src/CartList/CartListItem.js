import React, { useRef } from 'react';

import { View } from 'react-native';

import { Text, Button, List, Avatar, MD3Colors } from 'react-native-paper';
import { CART_ITEM_TYPE } from '@jmstechnologiesinc/cart';

import CartListProductItem from './CartListProductItem';
import ScreenWrapper from '../ScreenWrapper';
import { IMAGE_SIZE, imageKitLogo, imageKitStoreAvatar, itemSeparator } from '../utils';
import SwipeToDelete from '../SwipeToDelete/SwipeToDelete';
import { Item as JMSItem } from '../List/List';
import ListDivider from '../ListRow/ListDivider';
import ButtonWrapper from '../ButtonWrapper/ButtonWrapper';
import { getMainPhoto, MATERIAL_ICONS } from '@jmstechnologiesinc/commons';
import { localized } from '../Localization/Localization';
import { appTheme } from '../Theme/appTheme';

const CartListItem = ({
    title,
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
    const { vendor, type, description, isValid, data: productList, cartIndustryId } = item;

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

    // The store's logo when it has one, whole; otherwise its first photo, cut around its subject (a store's photo is a
    // scene, not a face). Drawn as MD3's list avatar (40 dp, IMAGE_SIZE.listAvatar), the store icon when it has none.
    const storeAvatarUri = vendor.logo
        ? imageKitLogo(vendor.logo, IMAGE_SIZE.listAvatar)
        : imageKitStoreAvatar(getMainPhoto(vendor.photos), IMAGE_SIZE.listAvatar);

    return (
        <>
            <List.Section title={localized(title)}>
                <JMSItem
                    title={vendor.title}
                    description={description}
                    descriptionStyle={isValid === false ? { color: MD3Colors.error50 } : null}
                    titleNumberOfLines={0}
                    descriptionNumberOfLines={0}
                    left={(props) =>
                        storeAvatarUri ? (
                            <Avatar.Image
                                style={props.style}
                                size={IMAGE_SIZE.listAvatar}
                                source={{ uri: storeAvatarUri }}
                            />
                        ) : (
                            <Avatar.Icon style={props.style} size={IMAGE_SIZE.listAvatar} icon={MATERIAL_ICONS.store} />
                        )
                    }
                />
            </List.Section>
            <List.Section>
                {productList?.map((product, index) => (
                    <SwipeToDelete
                        key={`swipeable-${index}`}
                        onSwipeableRightOpen={() => onDelete(vendor.id, product.cartId, cartIndustryId)}
                        handleSwipeChange={(value) => (isSwipedRef.current = value)}
                    >
                        <CartListProductItem
                            key={`cart-list-product-item-${index}`}
                            data={product}
                            onEdit={() => (isSwipedRef.current ? onEdit(product, item.vendor, cartIndustryId) : null)}
                            descriptionNumberOfLines={1}
                            showProductDescription={showProductDescription}
                            interpunctAttributeGroup={false}
                        />
                        {itemSeparator(index, productList.length) ? (
                            <ListDivider key={`cart-list-item-divider-${index}`} />
                        ) : null}
                    </SwipeToDelete>
                ))}
            </List.Section>
            <ButtonWrapper title={addTitle} onPress={() => onAdd(item.vendor, cartIndustryId)} />

            {renderTips ? renderTips(item) : null}
        </>
    );
};

export default CartListItem;
