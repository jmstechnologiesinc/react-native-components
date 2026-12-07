import React from 'react';

import { View } from 'react-native';

import { plurulize } from '@jmstechnologiesinc/commons';

import ListSection from '../List/ListSection';

import CartListProductItem from '../CartList/CartListProductItem';
import ListDivider from '../ListRow/ListDivider';
import { itemSeparator, localized } from '..';

const OrderProductList = ({ products = [], quantity }) => (
    <ListSection title={`${quantity} ${plurulize(localized('order.item'), quantity)}`}>
        {products.map((item, index) => (
            <View key={`product-item-${item.id}`}>
                <CartListProductItem data={item} interpunctAttributeGroup={false} />
                {itemSeparator(index, products.length) ? <ListDivider /> : null}
            </View>
        ))}
    </ListSection>
);

export default OrderProductList;
