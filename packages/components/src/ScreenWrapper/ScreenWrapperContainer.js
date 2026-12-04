import * as React from 'react';
import { View } from 'react-native';

import {
    LayoutContext,
    useAvailableWidth,
    useLayoutContext,
    useLayoutValue,
    useSideInset,
} from '../Layout/LayoutContext';

const containerPaddings = {
    top: 0,
    bottom: 0,
};

// The side padding is the system's one side inset (`useSideInset`, owner 2026-12-02): the window's MD3 margin (16
// compact, 24 from medium up) on a screen, a pane's own 16 inside a pane within the window's margins, and none inside
// a Layout `Body`, which owns it, so it is never doubled. `paddingLeft`/`paddingRight` set it explicitly.
export const ScreenWrapperContainer = ({
    withPaddingVertical = true,
    withPaddingHorizontal = true,
    paddingTop = containerPaddings.top,
    paddingBottom = containerPaddings.bottom,
    paddingLeft,
    paddingRight,
    style,
    children,
}) => {
    const parentLayout = useLayoutContext();
    const parentWidth = useAvailableWidth();
    const sideInset = useSideInset();
    const left = paddingLeft ?? sideInset;
    const right = paddingRight ?? sideInset;
    const padsSides = withPaddingHorizontal && !parentLayout.inBody;
    // Its content lays out in its width less the side padding it adds (`LayoutContext`), so a feed inside knows its
    // width before the first frame and never runs past the margin. The value comes from the layout's one constructor
    // (CH-05, F-05/F-26): every field kept but `paneSlot`, which was its own slot's, not its children's.
    const contentWidth = padsSides ? Math.max(0, parentWidth - left - right) : parentWidth;
    const layout = useLayoutValue(parentLayout, { width: contentWidth });
    return (
        <View
            style={[
                {
                    ...(withPaddingVertical && { paddingTop, paddingBottom }),
                    ...(padsSides && { paddingLeft: left, paddingRight: right }),
                },
                style,
            ]}
        >
            <LayoutContext.Provider value={layout}>{children}</LayoutContext.Provider>
        </View>
    );
};

export { containerPaddings };

export default ScreenWrapperContainer;
