import * as React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LayoutContext, useAvailableWidth, useLayoutContext } from '../Layout/LayoutContext';
import { usePaneContext } from '../Layout/PaneContext';
import { surfaceColor, useSurfaceConfig } from '../Layout/surfaces';
import { useAppTheme } from '../Theme/appTheme';

/**
 * A screen's frame: the safe-area insets, an optional scroll view, and the screen's background. Inside an MD3 pane
 * that is not the whole screen (PaneLayout), the container owns the colour (owner, 2026-12-01): the pane's surface, or
 * the window's surface container under a pane with no surface (a list beside its detail); the frame paints none. A
 * screen on its own, or a pane that is the whole screen (`fullBleed`), keeps the screen's background as before.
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
    const surfaces = useSurfaceConfig();
    const pane = usePaneContext();
    const theme = useAppTheme();
    const isInsetsBottom = insets.bottom === 0 ? theme.spacing.x4 : insets.bottom;
    // In any PaneLayout pane, the whole screen's included, the layout gives the color (its window or the pane's, by the
    // SurfaceConfig, `surfaces.js`); outside one the screen is one column and paints the config's `oneColumnWindow`
    // itself (theme's, else V2's light; final review revision §2.6, CH-62).
    const inLayout = pane.role !== null;
    // What it lays out in is its parents' width less the side insets it clears below (`LayoutContext`), so a body or a
    // feed inside knows its width before the first frame and never measures itself.
    const parentLayout = useLayoutContext();
    const parentWidth = useAvailableWidth();
    const contentWidth = Math.max(0, parentWidth - insets.left - insets.right);
    const layout = React.useMemo(() => ({ ...parentLayout, width: contentWidth }), [parentLayout, contentWidth]);

    const containerStyle = [
        styles.container,
        {
            backgroundColor: inLayout ? undefined : surfaceColor(theme, surfaces.oneColumnWindow),
            paddingTop: withTopInset ? insets.top : 0,
            paddingBottom: withBottomInset ? isInsetsBottom : 0,
            // Each side clears its own edge's inset (a phone on its side has a cutout on one side only). Beside a
            // navigation rail the host hands its screens the insets the rail left (`useAdaptiveNavigation`).
            paddingLeft: insets.left,
            paddingRight: insets.right,
        },
    ];

    return (
        <LayoutContext.Provider value={layout}>
            {withScrollView ? (
                <View style={containerStyle}>
                    <ScrollView
                        {...rest}
                        contentContainerStyle={contentContainerStyle}
                        alwaysBounceVertical={false}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {children}
                    </ScrollView>
                </View>
            ) : (
                <View style={[containerStyle, style]}>{children}</View>
            )}
        </LayoutContext.Provider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
