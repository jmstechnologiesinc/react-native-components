import React from 'react';

import { View } from 'react-native';

import RNSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Icon } from 'react-native-paper';
import { appTheme } from '../Theme/appTheme';

// What lies behind the row while it is swiped: the delete icon of Material's sample (developer.android.com, «Swipe to
// dismiss or update»), outlined as the app's other delete actions, in a list item's trailing icon colour and size (on-surface-variant, 24) at its 16 dp end
// padding. MD3 has no destructive colour (owner, 2026-12-14), so it is drawn as any other icon. It fills the row, so the
// row opens only when it has left the screen.
const dismissBackground = () => (
    <View
        style={{
            flex: 1,
            alignItems: 'flex-end',
            justifyContent: 'center',
            paddingHorizontal: appTheme.spacing.x4,
            backgroundColor: appTheme.colors.background,
        }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
    >
        <Icon source="delete-outline" size={appTheme.spacing.x6} color={appTheme.colors.onSurfaceVariant} />
    </View>
);

/**
 * Material's swipe to dismiss (Compose `SwipeToDismissBox`; owner, 2026-12-14: «arregla el deslizar con el patrón de
 * Material»): the row swiped from end to start past 56 dp (`SwipeToDismissBoxDefaults.positionalThreshold`) leaves the
 * screen and `onSwipeableRightOpen` removes it, with no button in between; the host's snackbar gives it back (Undo).
 * The row follows the finger as Compose's does (react-native-gesture-handler's default friction, 1).
 *
 * `enabled={false}` keeps the row from being swiped away while the order it belongs to is on its way (owner,
 * 2026-12-06).
 */
const Swipeable = ({ children, onSwipeableRightOpen, isRemoveable = true, enabled = true, handleSwipeChange }) => (
    <RNSwipeable
        enabled={enabled}
        rightThreshold={appTheme.spacing.x14}
        renderRightActions={isRemoveable ? dismissBackground : undefined}
        onSwipeableWillOpen={() => handleSwipeChange?.(false)}
        onSwipeableOpen={() => {
            handleSwipeChange?.(true);
            onSwipeableRightOpen?.();
        }}
    >
        <View style={{ backgroundColor: appTheme.colors.background, flex: 1 }}>{children}</View>
    </RNSwipeable>
);

export default Swipeable;
