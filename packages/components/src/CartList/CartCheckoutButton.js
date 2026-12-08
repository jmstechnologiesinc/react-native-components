import React, { memo } from 'react';

import { StyleSheet } from 'react-native';

import { Button } from 'react-native-paper';

import ScreenWrapper from '../ScreenWrapper';
import { appTheme } from '../Theme/appTheme';

/**
 * The checkout of the stores a cart entry groups (formattedCartList's checkout entry: one store, or every store of an
 * industry that checks out together).
 *
 * @param {{title: string, vendorIds: object, onPress?: (vendorIds: object) => void, disabled?: boolean}} props
 *     `disabled` while an order is on its way (owner, 2026-12-06)
 */
const CartCheckoutButton = ({ title, vendorIds, onPress, disabled = false }) => (
    <ScreenWrapper.Section withPaddingHorizontal style={styles.section}>
        <Button mode="contained" disabled={disabled} onPress={() => onPress?.(vendorIds)}>
            {title}
        </Button>
    </ScreenWrapper.Section>
);

const styles = StyleSheet.create({
    section: {
        paddingTop: appTheme.spacing.x8,
        paddingBottom: appTheme.spacing.x4,
    },
});

export default memo(CartCheckoutButton);
