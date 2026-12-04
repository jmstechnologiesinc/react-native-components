import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Portal, Surface } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';

import { paneMetrics } from './metrics';
import { PaneSurfaceContext } from './Pane';
import SheetHeader from './SheetHeader';
import { useSheetDismiss } from './useSheetDismiss';
import { useWindowSnapshot } from './useWindowSize';

/**
 * The side sheet's width: `metrics.sideSheetWidth` (360 dp in the theme's tokens), never wider than the window. 360 is
 * a **Daxir sizing decision** (owner, D6, 2026-12-03); MDC's 256 dp side sheet is an example only. One rule for the
 * sheet and for the width `PaneLayout` tells its content (F-18).
 *
 * @param {ReturnType<typeof paneMetrics>} metrics
 * @param {number} windowWidth
 * @returns {number} dp
 */
export const sideSheetWidthOf = (metrics, windowWidth) => Math.min(metrics.sideSheetWidth, windowWidth);

/**
 * An MD3 modal side sheet anchored to the trailing edge (Paper has none): a Paper `Portal` with a scrim
 * and a `Surface` 360dp wide (`sideSheetWidthOf`). PaneLayout uses it for the supporting pane of L3 below XL.
 *
 * Its container is MDC's modal side sheet: `surfaceContainerLow` with elevation level 1 as its shadow only, the color
 * and the shadow separate, no elevation tint (MDC lib/java/com/google/android/material/sidesheet/res/values/tokens.xml,
 * Version 34.0.0: `m3_comp_sheet_side_docked_modal_container_color` = `?attr/colorSurfaceContainerLow`,
 * `m3_comp_sheet_side_docked_modal_container_elevation` = `m3_sys_elevation_level1`; styles.xml
 * `Widget.Material3.SideSheet.Modal`). What stands in it stands on that color (`PaneSurfaceContext`; final review
 * revision §2.3 rule 5).
 *
 * Without `title` the sheet draws no header of its own (the pane inside brings its `PaneHeader`, which
 * adds the close button). Its body is a plain view the sheet's height (APG dialog; CH-41, F-07): what it holds
 * scrolls itself, as a pane does with its own scroller, so a pane's header, close button and footer stay in view
 * (a ScrollView here scrolled them away and left the pane's scroller nothing to scroll). The scrim dismisses on
 * press (a pointer affordance: it is hidden from assistive technology, `aria-hidden`, which React Native maps to
 * `importantForAccessibility="no-hide-descendants"` on Android). On the web it is a modal dialog
 * (`role="dialog"`, `aria-modal`, `aria-label` = `title` or `accessibilityLabel`) with `useModalFocus`'s keyboard
 * contract; on Android the back button dismisses it; on iOS it is VoiceOver's modal view and its escape gesture
 * dismisses it (`accessibilityViewIsModal`, `onAccessibilityEscape` on its outermost view, as Paper's `Modal` in its
 * Portal; CH-39, N-5). The app's content outside the Portal is not the sheet's to hide: how far VoiceOver's modal
 * reaches past Paper's Portal host is unverified on a device (Rev 6 §14).
 * Needs Paper's `Provider` (the Portal host).
 *
 * @param {{visible: boolean, onDismiss: () => void, title?: string, accessibilityLabel?: string,
 *     closeLabel?: string, children?: React.ReactNode, testID?: string}} props testIDs: `<testID>` (the
 *     sheet), `<testID>-scrim`, `<testID>-body`; default `side-sheet`
 */
const SideSheet = ({ visible, onDismiss, title, accessibilityLabel, closeLabel, children, testID = 'side-sheet' }) => {
    const theme = useAppTheme();
    const metrics = paneMetrics(theme);
    // Read as primitives (`useWindowSnapshot`), not the whole window: PaneLayout keeps a closed sheet mounted below XL,
    // and it renders on no height step and no resize that leaves its width the same (CH-03, AC1). The height is iOS's
    // only (below), and only while the sheet shows.
    const width = useWindowSnapshot((window) => sideSheetWidthOf(metrics, window.width));
    const iosHeight = useWindowSnapshot((window) => (visible && Platform.OS === 'ios' ? window.height : 0));
    const containerRef = useSheetDismiss({ visible, onDismiss });
    if (!visible) return null;

    return (
        <Portal>
            <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onAccessibilityEscape={onDismiss}>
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
                            width,
                            // On iOS Paper's Surface moves `top`/`bottom` to an outer shadow layer, and the
                            // surface itself (two layers in) cannot stretch to it: it is given the height.
                            ...(Platform.OS === 'ios' && { height: iosHeight }),
                            borderTopLeftRadius: metrics.sideSheetRadius,
                            borderBottomLeftRadius: metrics.sideSheetRadius,
                            // MDC's modal side sheet container role; `elevation={1}` above gives the shadow.
                            backgroundColor: theme.colors.surfaceContainerLow,
                        },
                    ]}
                >
                    <PaneSurfaceContext.Provider value={theme.colors.surfaceContainerLow}>
                        {title ? <SheetHeader title={title} onClose={onDismiss} closeLabel={closeLabel} /> : null}
                        <View style={styles.content} testID={`${testID}-body`}>
                            {children}
                        </View>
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
    // The body fills what the header leaves, so a pane in it gets a bounded height for its own scroller.
    content: {
        flex: 1,
    },
});

export default SideSheet;
