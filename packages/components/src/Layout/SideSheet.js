import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Portal, Surface } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';

import { paneMetrics } from './metrics';
import { PaneSurfaceContext } from './Pane';
import SheetHeader from './SheetHeader';
import { useSheetDismiss } from './useSheetDismiss';
import { useWindowSize } from './useWindowSize';

/**
 * An MD3 modal side sheet anchored to the trailing edge (Paper has none): a Paper `Portal` with a scrim
 * and a `Surface` 360dp wide (`paneMetrics`). PaneLayout uses it for the supporting pane of L3 below XL.
 *
 * Its container is MDC's modal side sheet: `surfaceContainerLow` with elevation level 1 as its shadow only, the color
 * and the shadow separate, no elevation tint (MDC lib/java/com/google/android/material/sidesheet/res/values/tokens.xml,
 * Version 34.0.0: `m3_comp_sheet_side_docked_modal_container_color` = `?attr/colorSurfaceContainerLow`,
 * `m3_comp_sheet_side_docked_modal_container_elevation` = `m3_sys_elevation_level1`; styles.xml
 * `Widget.Material3.SideSheet.Modal`). What stands in it stands on that color (`PaneSurfaceContext`; final review
 * revision §2.3 rule 5).
 *
 * Without `title` the sheet draws no header of its own (the pane inside brings its `PaneHeader`, which
 * adds the close button). The scrim dismisses on press (a pointer affordance: it is hidden from assistive
 * technology). On the web it is a modal dialog (`role="dialog"`, `aria-modal`, `aria-label` = `title` or
 * `accessibilityLabel`) with `useModalFocus`'s keyboard contract; on Android the back button dismisses it.
 * Needs Paper's `Provider` (the Portal host).
 *
 * @param {{visible: boolean, onDismiss: () => void, title?: string, accessibilityLabel?: string,
 *     closeLabel?: string, children?: React.ReactNode, testID?: string}} props testIDs: `<testID>` (the
 *     sheet), `<testID>-scrim`; default `side-sheet`
 */
const SideSheet = ({ visible, onDismiss, title, accessibilityLabel, closeLabel, children, testID = 'side-sheet' }) => {
    const theme = useAppTheme();
    const metrics = paneMetrics(theme);
    const window = useWindowSize();
    const containerRef = useSheetDismiss({ visible, onDismiss });
    if (!visible) return null;

    return (
        <Portal>
            <View style={StyleSheet.absoluteFill}>
                <Pressable
                    testID={`${testID}-scrim`}
                    focusable={false}
                    aria-hidden
                    onPress={onDismiss}
                    style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.backdrop }]}
                />
                <Surface
                    ref={containerRef}
                    testID={testID}
                    role="dialog"
                    aria-modal
                    aria-label={title ?? accessibilityLabel}
                    elevation={1}
                    style={[
                        styles.sheet,
                        {
                            width: Math.min(metrics.sideSheetWidth, window.width),
                            // On iOS Paper's Surface moves `top`/`bottom` to an outer shadow layer, and the
                            // surface itself (two layers in) cannot stretch to it: it is given the height.
                            ...(Platform.OS === 'ios' && { height: window.height }),
                            borderTopLeftRadius: metrics.sideSheetRadius,
                            borderBottomLeftRadius: metrics.sideSheetRadius,
                            // MDC's modal side sheet container role; `elevation={1}` above gives the shadow.
                            backgroundColor: theme.colors.surfaceContainerLow,
                        },
                    ]}
                >
                    <PaneSurfaceContext.Provider value={theme.colors.surfaceContainerLow}>
                        {title ? <SheetHeader title={title} onClose={onDismiss} closeLabel={closeLabel} /> : null}
                        <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
                    </PaneSurfaceContext.Provider>
                </Surface>
            </View>
        </Portal>
    );
};

const styles = StyleSheet.create({
    sheet: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
    },
    content: {
        flexGrow: 1,
    },
});

export default SideSheet;
