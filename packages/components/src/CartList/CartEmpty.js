import React from 'react';

import { StyleSheet } from 'react-native';

import { localized } from '../Localization/Localization';
import ScreenWrapper from '../ScreenWrapper';
import TNEmptyStateView from '../truly-native/TNEmptyStateView';

/**
 * An empty cart, with the way back to where a cart starts (`onStartShopping`: the stores).
 *
 * @param {{onStartShopping?: () => void}} props
 */
const CartEmpty = ({ onStartShopping }) => (
    <ScreenWrapper.Container style={styles.fill}>
        <TNEmptyStateView
            emptyStateConfig={{
                title: localized('yourCartIsEmpty'),
                description: localized('addProductsVendorsWillShowHere'),
                buttonName: localized('startShopping'),
                onPress: onStartShopping,
            }}
        />
    </ScreenWrapper.Container>
);

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
});

export default CartEmpty;
