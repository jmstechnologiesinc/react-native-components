import React from 'react';

import { View } from 'react-native';

import { plurulize } from '@jmstechnologiesinc/commons';

import ListSection from '../List/ListSection';

import ListDivider from '../ListRow/ListDivider';
import { itemSeparator, localized } from '..';
import OrderProductLine from './OrderProductLine';

const OrderProductList = ({ products = [], quantity }) => (
    <ListSection title={`${quantity} ${plurulize(localized('order.item'), quantity)}`}>
        {products.map((item, index) => (
            // Keyed by its cart line: one product chosen twice with other options is two lines (placeNewOrder keeps
            // the cart's lines, `cartId` included).
            <View key={`product-item-${item.cartId}`}>
                <OrderProductLine line={item} />
                {itemSeparator(index, products.length) ? <ListDivider /> : null}
            </View>
        ))}
    </ListSection>
);

export default OrderProductList;
