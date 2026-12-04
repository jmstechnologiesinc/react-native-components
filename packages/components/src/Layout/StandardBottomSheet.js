import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import BottomSheet, { BottomSheetView } from '@jmstechnologiesinc/bottom-sheet';
import { Surface } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import { STANDARD_SPRINGS, springConfig } from '../Theme/motion';
import { paneMetrics } from './metrics';
import { PaneSurfaceContext } from './Pane';

// The sheet's state, for its handle: gorhom renders the handle as a component of its own.
const SheetStateContext = createContext({ expanded: false, onToggle: null, testID: null });

/**
 * MD3's drag handle (androidx compose material3 BottomSheetDefaults.DragHandle): 32 × 4 in `onSurfaceVariant`, 22 dp
 * above and below for a 48 dp target. It drags the sheet (gorhom's handle gesture) and, as Compose's, expands or
 * collapses it when activated, so a keyboard or a screen reader reaches both heights.
 */
const DragHandle = () => {
    const theme = useAppTheme();
    const metrics = paneMetrics(theme);
    const { expanded, onToggle, testID } = useContext(SheetStateContext);
    return (
        <Pressable
            role="button"
            aria-label={localized('global.bottomSheetDragHandle')}
            aria-expanded={expanded}
            accessibilityHint={localized(expanded ? 'global.collapseBottomSheet' : 'global.expandBottomSheet')}
            onPress={onToggle}
            style={[styles.handle, { paddingVertical: metrics.dragHandleVerticalPadding }]}
            testID={`${testID}-handle`}
        >
            <View
                style={{
                    width: metrics.dragHandle.width,
                    height: metrics.dragHandle.height,
                    borderRadius: metrics.dragHandle.height / 2,
                    backgroundColor: theme.colors.onSurfaceVariant,
                }}
            />
        </Pressable>
    );
};

/** The sheet's container: MD3's level 1 shadow under the background gorhom styles (`backgroundStyle`). */
const Background = ({ style }) => <Surface elevation={1} style={style} pointerEvents="none" />;

/**
 * An MD3 standard bottom sheet (androidx compose material3 BottomSheetScaffold): non-modal, beside the content it
 * covers, between two heights — `peekHeight` collapsed (MD3's 56 plus the bottom inset the sheet clears) and its
 * content's height expanded — by drag or by its handle. Container `surfaceContainerLow` with the «extra large» top
 * corners and level 1 shadow, motion the standard scheme's default spatial spring. It is the library's draggable
 * sheet, the bottom-sheet fork's `BottomSheet` used directly (@gorhom/bottom-sheet; as `AddressSelectionSheet` does)
 * and dressed in MD3's values, its height controlled by its `index` prop alone (the library snaps when it changes;
 * CH-40, F-28, F-76): `GorhomBottomSheetWrapper` stays the map sheets' own. PaneLayout draws L2B's supporting pane
 * in it on compact windows.
 *
 * Its content is the library's measured view (`BottomSheetView`, gorhom «dynamic sizing»): its height is the expanded
 * detent. Moving it to the library's scrollable (`BottomSheetScrollView`) with a guard on the expanded index is CH-42
 * (F-08), ordered after the device check (Rev 6 §18.3, §14; handoff B2): a scrollable changes the native gestures,
 * the only consumer's pane holds its own scroller, and the expanded index when the content is no taller than the peek
 * is unverified.
 *
 * The sheet is not one accessible element: the library's defaults (`accessible`, «Bottom Sheet», role `adjustable`,
 * which react-native-web renders as `role="slider"` with no value) would wrap the pane's own named region in an
 * invalid slider, and on native group the whole pane into one element. They are turned off through the library's
 * documented props (CH-37, F-63, N-6); the region below names the content, the handle carries the sheet's state.
 *
 * @param {{expanded: boolean, onExpandedChange: (expanded: boolean) => void, peekHeight: number,
 *     bottomInset?: number, topInset?: number, accessibilityLabel?: string, children?: React.ReactNode,
 *     testID?: string}} props `topInset` keeps the expanded sheet below the window's top inset; testIDs
 *     `<testID>`, `<testID>-handle` (default `standard-bottom-sheet`)
 */
const StandardBottomSheet = ({
    expanded,
    onExpandedChange,
    peekHeight,
    bottomInset = 0,
    topInset = 0,
    accessibilityLabel,
    children,
    testID = 'standard-bottom-sheet',
}) => {
    const theme = useAppTheme();
    const metrics = paneMetrics(theme);
    // The peek, then the content's own height (gorhom's dynamic sizing adds it): index 0 collapsed, 1 expanded. Kept
    // while the peek is the same: the library derives its detents from this array's identity.
    const snapPoints = useMemo(() => [peekHeight], [peekHeight]);
    const animationConfigs = useMemo(() => springConfig(STANDARD_SPRINGS.defaultSpatial), []);
    const backgroundStyle = useMemo(
        () => ({
            backgroundColor: theme.colors.surfaceContainerLow,
            borderTopLeftRadius: metrics.bottomSheetRadius,
            borderTopRightRadius: metrics.bottomSheetRadius,
        }),
        [metrics.bottomSheetRadius, theme.colors.surfaceContainerLow]
    );

    const onChange = useCallback(
        (index) => {
            if (index >= 0 && index > 0 !== expanded) onExpandedChange(index > 0);
        },
        [expanded, onExpandedChange]
    );
    const onToggle = useCallback(() => onExpandedChange(!expanded), [expanded, onExpandedChange]);
    const sheetState = useMemo(() => ({ expanded, onToggle, testID }), [expanded, onToggle, testID]);

    return (
        <SheetStateContext.Provider value={sheetState}>
            <BottomSheet
                index={expanded ? 1 : 0}
                snapPoints={snapPoints}
                enableDynamicSizing
                topInset={topInset}
                onChange={onChange}
                backgroundStyle={backgroundStyle}
                backgroundComponent={Background}
                handleComponent={DragHandle}
                animationConfigs={animationConfigs}
                accessible={false}
                accessibilityLabel={null}
                accessibilityRole={null}
            >
                <BottomSheetView>
                    <View
                        style={{ paddingBottom: bottomInset }}
                        role="region"
                        aria-label={accessibilityLabel}
                        testID={testID}
                    >
                        {/* What stands in the sheet stands on its container (final review revision §2.3 rule 5). */}
                        <PaneSurfaceContext.Provider value={theme.colors.surfaceContainerLow}>
                            {children}
                        </PaneSurfaceContext.Provider>
                    </View>
                </BottomSheetView>
            </BottomSheet>
        </SheetStateContext.Provider>
    );
};

const styles = StyleSheet.create({
    handle: {
        alignItems: 'center',
    },
});

export default StandardBottomSheet;
