import React from 'react';

import { View } from 'react-native';

import { Text, TouchableRipple } from 'react-native-paper';

import { accessibilityProps, isWeb } from '../accessibility';
import { appTheme } from '../Theme/appTheme';

export const TABS_ITEM_VARIANTS = Object.freeze({ primary: 'primary' });

const labelColor = (isSelected) => (isSelected ? appTheme.colors.primary : appTheme.colors.onSurfaceVariant);

/**
 * A tab (`accessibilityRole="tab"`, selected state; `aria-selected` on the web). On the web only the
 * selected tab is in the Tab order (`tabIndex` 0, the rest -1): `Tabs.List` moves between them with the
 * arrow keys.
 *
 * `variant`: omitted keeps the library's original look (a 2dp full-width underline); `'primary'` is the MD3
 * primary tab — 48dp tall, a 3dp indicator with rounded top corners under the label's width, and no layout
 * shift when the selection moves.
 */
const TabsItem = ({ title, isSelected, onPress, style, variant, disabled, accessibilityLabel, testID }) => {
    const semantics = {
        ...accessibilityProps({
            role: 'tab',
            label: accessibilityLabel,
            selected: !!isSelected,
            ...(disabled !== undefined && { disabled: !!disabled }),
        }),
        ...(isWeb() && { tabIndex: isSelected ? 0 : -1 }),
        ...(disabled !== undefined && { disabled }),
        ...(testID !== undefined && { testID }),
    };

    if (variant === TABS_ITEM_VARIANTS.primary) {
        return (
            <TouchableRipple onPress={onPress} style={[styles.primaryTab, style]} {...semantics}>
                <View style={styles.primaryContent}>
                    <Text style={{ color: labelColor(isSelected) }} variant="titleSmall">
                        {title}
                    </Text>
                    {isSelected ? <View style={styles.primaryIndicator} /> : null}
                </View>
            </TouchableRipple>
        );
    }

    return (
        <TouchableRipple
            onPress={onPress}
            style={[
                {
                    paddingHorizontal: appTheme.spacing.x4,
                    paddingVertical: appTheme.spacing.x4,
                    ...(isSelected && {
                        borderColor: appTheme.colors.primary,
                        borderBottomWidth: SECONDARY_INDICATOR_THICKNESS,
                    }),
                },
                style,
            ]}
            {...semantics}
        >
            <Text style={{ color: labelColor(isSelected) }} variant="labelLarge">
                {title}
            </Text>
        </TouchableRipple>
    );
};

// MD3 tab indicators: 3dp on a primary tab, 2dp on a secondary one.
const INDICATOR_THICKNESS = 3;
const SECONDARY_INDICATOR_THICKNESS = 2;

const styles = {
    primaryTab: {
        paddingHorizontal: appTheme.spacing.x4,
    },
    // The indicator is positioned against this box, which is exactly the label's width and the tab's height.
    primaryContent: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: appTheme.spacing.x12,
    },
    // MD3 primary tab indicator: as wide as the label (at least 24dp), 3dp thick, top corners rounded.
    primaryIndicator: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        minWidth: appTheme.spacing.x6,
        height: INDICATOR_THICKNESS,
        borderTopLeftRadius: INDICATOR_THICKNESS,
        borderTopRightRadius: INDICATOR_THICKNESS,
        backgroundColor: appTheme.colors.primary,
    },
};

export default TabsItem;
