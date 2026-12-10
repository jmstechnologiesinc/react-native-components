import React from 'react';

import { StyleSheet, View } from 'react-native';

import { isNumeric } from '@jmstechnologiesinc/commons';

import { IconButton, Text } from 'react-native-paper';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

import { useAppTheme } from '../Theme/appTheme';
import { localized } from '../Localization/Localization';

const QuantityButton = ({ value, minQuantity, maxQuantity, isDisabled, onPress }) => {
    const { colors, roundness, spacing } = useAppTheme();
    let count = isNumeric(value) ? value : 0;
    const isDecreaseButtonDisabled = isDisabled || count === 0 || (isNumeric(minQuantity) && count <= minQuantity);
    const isIncreaseButtonDisabled =
        isDisabled || maxQuantity === 0 || (isNumeric(maxQuantity) && count >= maxQuantity);

    const onDecrease = () => {
        if (isDecreaseButtonDisabled) {
            return;
        }

        const results = count - 1;
        onPress(results);
    };

    const onIncrease = () => {
        if (isIncreaseButtonDisabled) {
            return;
        }

        const results = count + 1;
        onPress(results);
    };

    // The gallery's quantity selector (developer.android.com/design/ui/gallery/shopping/product-details): one tonal box
    // holding −, the count and +, no outline, as tall as the button beside it and shaped like it (Paper's 5 ×
    // roundness, as its Button). MD3 has no stepper, so its parts are MD3's (owner, 2026-12-03): the fill is
    // `secondaryContainer` with `onSecondaryContainer` content (m3 color roles: «for recessive components like tonal
    // buttons»), disabled as MD3's disabled state (`surfaceDisabled`, `onSurfaceDisabled`); − and + are Paper's
    // standard 40 dp icon buttons with MD3's 48 × 48 target (m3 icon buttons › specs: «must have a target size of
    // 48x48dp»). A touch never reaches past its parent on Android, so the row is the targets' 48 tall and the 40 dp box
    // is drawn behind them, centred, not around them.
    const box = {
        top: spacing.x1,
        bottom: spacing.x1,
        borderRadius: 5 * roundness,
        backgroundColor: isDisabled ? colors.surfaceDisabled : colors.secondaryContainer,
    };
    const target = { margin: (spacing.x12 - spacing.x10) / 2 };
    return (
        <View style={[styles.row, { height: spacing.x12 }]}>
            <View style={[StyleSheet.absoluteFill, box]} />
            <IconButton
                disabled={isDecreaseButtonDisabled}
                icon={MATERIAL_ICONS.decrease}
                iconColor={colors.onSecondaryContainer}
                // An icon-only button needs an accessible name (reactnative.dev/docs/accessibility).
                accessibilityLabel={localized('global.removeOne')}
                onPress={onDecrease}
                style={target}
            />
            {/* The count reads with the action row's button label (MD3 labelLarge). */}
            <Text
                style={{ color: isDisabled ? colors.onSurfaceDisabled : colors.onSecondaryContainer }}
                variant="labelLarge"
            >
                {count}
            </Text>
            <IconButton
                disabled={isIncreaseButtonDisabled}
                icon={MATERIAL_ICONS.increment}
                iconColor={colors.onSecondaryContainer}
                accessibilityLabel={localized('global.addOne')}
                onPress={onIncrease}
                style={target}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
});

export default QuantityButton;
