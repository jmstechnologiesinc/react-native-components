import React from 'react';

import { StyleSheet, View } from 'react-native';

import { isNumeric } from '@jmstechnologiesinc/commons';

import { IconButton, Text } from 'react-native-paper';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

import { appTheme } from '../Theme/appTheme';

const QuantityButton = ({ value, minQuantity, maxQuantity, isDisabled, onPress }) => {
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

    // The gallery's quantity selector (developer.android.com/design/ui/gallery/shopping/multi-task): one outlined box
    // holding −, the count and +, as tall as the button beside it and shaped like it. MD3 has no stepper, so the box is
    // MD3's outlined button: 40 dp, a 1 dp `outline`, the buttons' corner (Paper's 5 × roundness, as its Button), and
    // inside it Paper's standard icon buttons, flush (their own margin would grow the box past 40 dp). Paper's standard
    // size, not the Figma panel's 64 (owner, 2026-12-02).
    return (
        <View style={[styles.box, { borderColor: appTheme.colors.outline, borderRadius: 5 * appTheme.roundness }]}>
            <IconButton
                disabled={isDecreaseButtonDisabled}
                icon={MATERIAL_ICONS.decrease}
                onPress={onDecrease}
                style={styles.icon}
            />
            {/* The count reads with the action row's button label (MD3 labelLarge); disabled text is onSurface at
                38 % (MD3 disabled state, Paper's onSurfaceDisabled). */}
            <Text
                style={{ ...(isDisabled ? { color: appTheme.colors.onSurfaceDisabled } : null) }}
                variant="labelLarge"
            >
                {count}
            </Text>
            <IconButton
                disabled={isIncreaseButtonDisabled}
                icon={MATERIAL_ICONS.increment}
                onPress={onIncrease}
                style={styles.icon}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    box: {
        flexDirection: 'row',
        alignItems: 'center',
        height: appTheme.spacing.x10,
        borderWidth: 1,
        overflow: 'hidden',
    },
    icon: { margin: 0 },
});

export default QuantityButton;
