import * as React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePaneContext } from '../Layout/PaneContext';
import { appTheme } from '../Theme/appTheme';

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
    const pane = usePaneContext();
    const isInsetsBottom = insets.bottom === 0 ? appTheme.spacing.x4 : insets.bottom;
    const inPane = pane.role !== null && !pane.fullBleed;

    const containerStyle = [
        styles.container,
        {
            backgroundColor: inPane ? undefined : appTheme.colors.background,
            paddingTop: withTopInset ? insets.top : 0,
            paddingBottom: withBottomInset ? isInsetsBottom : 0,
            paddingLeft: insets.left,
            paddingRight: insets.left,
        },
    ];

    return (
        <>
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
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
