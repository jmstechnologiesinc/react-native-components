import * as React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LayoutContext, useAvailableWidth, useLayoutContext, useLayoutValue } from '../Layout/LayoutContext';
import { PaneSurfaceProvider, usePaneSurfaceColor } from '../Layout/Pane';
import { usePaneContext } from '../Layout/PaneContext';
import { useAppTheme } from '../Theme/appTheme';

/**
 * A screen's frame: the safe-area insets, an optional scroll view, and the screen's background. In any PaneLayout
 * pane, a pane that is the whole screen (`fullBleed`) included, the layout owns the colour (its window or the pane's,
 * by the SurfaceConfig); the frame paints none. A screen outside any layout paints the surface it stands on: a
 * sheet's container (a map sheet's content or footer), else the theme's `oneColumnWindow`.
 *
 * `style` adds to the frame's view either way; with the scroll view the caller's props (`...rest`) go to it and win
 * over its defaults (no vertical bounce, no indicator, taps kept with the keyboard up). In a pane the layout scrolls
 * itself (`usePaneContext().inLayoutScroll`: L2B's panes below each other, `supportingBelow`) it draws no scroll view
 * of its own: one scroll for the window, none nested in it.
 */
export default function ScreenWrapper({
    children,
    withScrollView = true,
    withBottomInset = true,
    withTopInset = false,
    style,
    contentContainerStyle,
    ...rest
}) {
    const insets = useSafeAreaInsets();
    const pane = usePaneContext();
    const theme = useAppTheme();
    const isInsetsBottom = insets.bottom === 0 ? theme.spacing.x4 : insets.bottom;
    // In any PaneLayout pane, the whole screen's included, the layout gives the color (its window or the pane's, by the
    // SurfaceConfig, `surfaces.js`); outside one it paints what it stands on (`usePaneSurfaceColor`): a sheet's
    // container (§2.3 rule 5), else, one column, the theme's `oneColumnWindow` (final review revision §2.6, CH-62).
    const inLayout = pane.role !== null;
    const standsOn = usePaneSurfaceColor();
    // What it lays out in is its parents' width less the side insets it clears below (`LayoutContext`), so a body or a
    // feed inside knows its width before the first frame and never measures itself.
    const parentLayout = useLayoutContext();
    const parentWidth = useAvailableWidth();
    const contentWidth = Math.max(0, parentWidth - insets.left - insets.right);
    const layout = useLayoutValue(parentLayout, { width: contentWidth });

    const containerStyle = [
        styles.container,
        {
            backgroundColor: inLayout ? undefined : standsOn,
            paddingTop: withTopInset ? insets.top : 0,
            // In the layout's one scroll the panes follow each other: the scroll and its pinned footer clear the
            // window's bottom, not each pane (no gap between the focus pane and the supporting one).
            paddingBottom: withBottomInset && !pane.inLayoutScroll ? isInsetsBottom : 0,
            // Each side clears its own edge's inset (a phone on its side has a cutout on one side only). Beside a
            // navigation rail the host hands its screens the insets the rail left (`useAdaptiveNavigation`).
            paddingLeft: insets.left,
            paddingRight: insets.right,
        },
        style,
    ];

    // Its content stands on that same color, painted here or by the layout (`PaneSurfaceProvider`).
    return (
        <PaneSurfaceProvider color={standsOn}>
            <LayoutContext.Provider value={layout}>
                {withScrollView && !pane.inLayoutScroll ? (
                    <View style={containerStyle}>
                        <ScrollView
                            alwaysBounceVertical={false}
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            {...rest}
                            contentContainerStyle={contentContainerStyle}
                        >
                            {children}
                        </ScrollView>
                    </View>
                ) : (
                    <View style={containerStyle}>{children}</View>
                )}
            </LayoutContext.Provider>
        </PaneSurfaceProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
