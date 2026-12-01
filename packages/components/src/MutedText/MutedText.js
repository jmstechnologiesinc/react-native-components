import React from 'react';

import { Text } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';

/**
 * Secondary body text in `onSurfaceVariant`: an empty section's line («No open tasks»), a hint.
 *
 * @param {{children?: React.ReactNode, variant?: string, style?: any}} props `variant` is an MD3 type role (default
 *     `bodyMedium`); every other prop is Paper Text's (`numberOfLines`, `testID`, `accessibilityRole`, …)
 */
const MutedText = ({ children, variant = 'bodyMedium', style, ...rest }) => {
    const { colors } = useAppTheme();
    return (
        <Text variant={variant} {...rest} style={[{ color: colors.onSurfaceVariant }, style]}>
            {children}
        </Text>
    );
};

export default MutedText;
