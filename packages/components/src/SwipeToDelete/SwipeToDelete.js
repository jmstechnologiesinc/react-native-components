import React from 'react';

import { View } from 'react-native';

import RNSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Text, TouchableRipple } from 'react-native-paper';
import { localized } from '../Localization/Localization';
import { appTheme } from '../Theme/appTheme';

let row = [];
let prevOpenedRow;

const rightSwipeActions = (onClick) => {
    return (
        <TouchableRipple
            style={{
                backgroundColor: appTheme.colors.error,
                justifyContent: 'center',
                alignItems: 'flex-end',
            }}
            onPress={onClick}
        >
            <Text
                variant="labelLarge"
                style={{
                    color: appTheme.colors.onError,
                    paddingHorizontal: appTheme.spacing.x6,
                }}
            >
                {localized('remove')}
            </Text>
        </TouchableRipple>
    );
};

const closeRow = (index) => {
    if (prevOpenedRow && prevOpenedRow !== row[index]) {
        prevOpenedRow.close();
    }
    prevOpenedRow = row[index];
};

// `enabled={false}` keeps the row from being swiped away while the order it belongs to is on its way (owner,
// 2026-12-06).
const Swipeable = ({ children, onSwipeableRightOpen, index, isRemoveable = true, enabled = true, handleSwipeChange }) => (
    <RNSwipeable
        enabled={enabled}
        friction={2}
        leftThreshold={80}
        rightThreshold={41}
        renderRightActions={() => (isRemoveable ? rightSwipeActions(onSwipeableRightOpen) : null)}
        onSwipeableWillOpen={() => handleSwipeChange?.(false)}
        onSwipeableOpen={() => {
            handleSwipeChange?.(true);
            closeRow(index);
        }}
        ref={(ref) => (row[index] = ref)}
    >
        <View style={{ backgroundColor: appTheme.colors.background, flex: 1 }}>{children}</View>
    </RNSwipeable>
);

export default Swipeable;
