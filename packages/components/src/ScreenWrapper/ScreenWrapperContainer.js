import * as React from 'react';
import { View } from 'react-native';
import { MD3LightTheme } from '@jmstechnologiesinc/react-native-paper';

import { useLayoutContext } from '../Layout/LayoutContext';

const containerPaddings = {
    top: 0,
    bottom: 0,
    left: MD3LightTheme.spacing.x4,
    right: MD3LightTheme.spacing.x4,
};

// The side padding is the screen's margin. Inside a Layout `Body` the body owns the window's margin (MD3's 16 / 24),
// so a container there adds none of its own and never doubles it; everywhere else it keeps its 16.
export const ScreenWrapperContainer = ({
    withPaddingVertical = true,
    withPaddingHorizontal = true,
    paddingTop = containerPaddings.top,
    paddingBottom = containerPaddings.bottom,
    paddingLeft = containerPaddings.left,
    paddingRight = containerPaddings.right,
    style,
    children,
}) => {
    const { inBody } = useLayoutContext();
    return (
        <View
            style={[
                {
                    ...(withPaddingVertical && { paddingTop, paddingBottom }),
                    ...(withPaddingHorizontal && !inBody && { paddingLeft, paddingRight }),
                },
                style,
            ]}
        >
            {children}
        </View>
    );
};

export { containerPaddings };

export default ScreenWrapperContainer;
